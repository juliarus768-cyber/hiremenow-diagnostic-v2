const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

test('diagnostic endpoint: migration and preserved contract', async t => {
  const { onRequestPost, onRequestOptions } = await import(pathToFileURL(path.resolve(__dirname, '../functions/api/diagnostic.js')));
  const originalFetch = global.fetch;
  const body = { jobTitle: 'Office Coordinator', resumeText: 'Synthetic job seeker. Coordinated schedules and processed invoices.' };
  const headings = ['What I See First', 'Summary and Introduction', 'Experience Section', 'Language and Mechanics', 'Format and First Impression', 'Overall Strategy'];
  const report = headings.map(heading => heading + '\nSynthetic report content.').join('\n\n');
  const context = data => ({ request: new Request('https://example.test/api/diagnostic', { method: 'POST', body: JSON.stringify(data) }), env: { OPENAI_API_KEY: 'fake-test-key' } });
  const ok = data => new Response(JSON.stringify(data), { status: 200 });
  const message = content => ({ type: 'message', role: 'assistant', phase: 'final_answer', content });
  const text = value => ({ type: 'output_text', text: value });
  let calls = [];
  try {
    for (const jobPosting of ['', 'Synthetic posting: scheduling and invoicing.']) {
      await t.test(jobPosting ? 'with posting' : 'without posting', async () => {
        calls = [];
        global.fetch = async (url, init) => {
          calls.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization });
          return ok({ status: 'completed', output: [{ type: 'reasoning' }, { ...message([text('ignore commentary')]), phase: 'commentary' }, message([text(report)])] });
        };
        const response = await onRequestPost(context({ ...body, jobPosting }));
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { result: report });
        assert.equal(calls.length, 1);
        assert.equal(calls[0].url, 'https://api.openai.com/v1/responses');
        assert.equal(calls[0].auth, 'Bearer fake-test-key');
        const request = calls[0].body;
        assert.equal(request.model, 'gpt-6-luna');
        assert.equal(request.store, false);
        assert.equal(request.reasoning.effort, 'none');
        assert.equal(request.text.verbosity, 'medium');
        assert.equal(request.max_output_tokens, 1200);
        assert.ok(!('temperature' in request));
        assert.ok(request.input[0].content.includes('Overall Strategy'));
        assert.ok(request.input[1].content.includes(jobPosting || 'No job posting provided'));
      });
    }
    await t.test('validates inputs without calling API', async () => {
      global.fetch = async () => assert.fail('unexpected API call');
      for (const data of [{...body, jobTitle:''}, {...body, resumeText:' '}]) assert.equal((await onRequestPost(context(data))).status, 400);
      assert.equal((await onRequestPost({request:new Request('https://example.test',{method:'POST',body:'not json'}),env:{}})).status,400);
      assert.equal((await onRequestOptions()).status,204);
    });
    await t.test('multiple output text blocks', async () => {
      global.fetch = async () => ok({status:'completed',output:[message([text('First'),text('Second')])]});
      assert.deepEqual(await (await onRequestPost(context(body))).json(),{result:'First\nSecond'});
    });
    await t.test('incomplete, failed, malformed and refusal responses are errors', async () => {
      for (const data of [{status:'incomplete',output:[message([text(report)])]},{status:'failed'},{status:'completed',output:[message([{type:'refusal',refusal:'No'}])]},{status:'completed',output:[message([text(' ')])]}]) {
        global.fetch = async () => ok(data);
        assert.ok((await onRequestPost(context(body))).status >= 400);
      }
      global.fetch = async () => new Response('bad json', {status:200});
      assert.equal((await onRequestPost(context(body))).status,502);
    });
    await t.test('upstream and network errors with no retired-model retry', async () => {
      let count=0;
      global.fetch = async () => { count++; return new Response(JSON.stringify({error:{message:'Synthetic error'}}),{status:429}); };
      assert.equal((await onRequestPost(context(body))).status,429);
      assert.equal(count,1);
      global.fetch = async () => {throw new Error('offline')};
      assert.equal((await onRequestPost(context(body))).status,502);
    });
  } finally { global.fetch = originalFetch; }
});
