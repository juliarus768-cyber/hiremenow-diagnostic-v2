# OpenAI migration decision ledger

Application: Hire Me Now Career Positioning Diagnostic, Cloudflare Pages.
Approved Dec 22, 2026: reuse the existing server-side key; replace retiring GPT-4.1 mini and GPT-4o mini with GPT-6 Luna; preserve the report, privacy settings, website and links. Test synthetic resumes in preview, then publish only on success.

| Capability | Decision and evidence |
|---|---|
| Model selection | GPT-6 Luna is the official replacement for both retiring models (Jan 14, 2027); lower standard token prices. https://developers.openai.com/api/docs/deprecations and https://developers.openai.com/api/docs/models/gpt-6-luna |
| Instruction naming / prompts | No instruction files changed. Exact original system/user prompts preserved. |
| Responses API / provider | Already direct HTTP fetch to OpenAI Responses; same Cloudflare Pages function and JSON contract; no framework or new dependency. |
| Streaming / WebSockets | Not applicable to one buffered report; preserve HTTP. No tool loops, no intermediate output. |
| Privacy / residency | Preserve store:false and current standard endpoint; no change to logs, browser storage, privacy notice or regional configuration. No claim of ZDR. |
| Processing tiers | Preserve standard processing; no additional paid tier. |
| Cache keys / retention / breakpoints | Preserve provider default caching, no stored response IDs, no added explicit cache or retention changes in this privacy-sensitive single-turn tool. Revisit explicit static-prefix caching only if justified by traffic and a separate approved privacy assessment. No reusable previous response ID for diagnostics. |
| State / instruction persistence / compaction | Single independent request; no state, response chaining, history replay or compaction. Instructions resent every call. |
| Reasoning / summaries / phases | Effort none preserves former non-reasoning behavior; no summaries or encrypted replay. Parse final assistant output text blocks, skip commentary and non-text, reject incomplete responses. |
| Verbosity / output budget | Medium retains intended 2–4 paragraphs per section and 500-word prompt cap; original 1200 token cap unchanged. No custom sampling needed. |
| Structured output | Existing prose contract and frontend six-section validation retained; no new output schema. |
| Tool choice/search/parallel/programmatic/interfaces | No external tools in this workload. Not applicable. |
| Rollout | Separate branch and Cloudflare preview; real fictional-data checks required before merge; production smoke test after deployment. |

Validation: Node endpoint tests pass (with and without posting, invalid inputs, structured output, upstream errors, incomplete results, no retired-model retry). Frontend unchanged; its previous suite's exact API-byte-equality assertion now checks the unchanged prompt instead. Browser suite and live preview results pending.
