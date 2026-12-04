# Free transcription provider memo (W0-T5)

Date: 4 Dec 2026. Status: memo only. Approval and key are parked as DEBT-17; no key is requested or stored here. Figures come from web search summaries and third-party pages, not an account console; confirm on the provider's own page before relying on them. Test with fictional English and Hindi clips only.

| | Groq Whisper (large-v3 / large-v3-turbo) | Deepgram (Nova-3) |
|---|---|---|
| Free quota | Free tier, no card. Commonly listed: 20 requests/min, 2,000/day, 7,200 audio seconds/hour, 28,800/day (org level). One Dec 2026 article reports a cut effective 14 Dec (about 2 hours of audio per day); unverified, check the console. | $200 one-time credit for new accounts, no card (expiry reported inconsistently: none vs 1 year). |
| Price after quota | Pay per audio hour (whisper-large-v3-turbo is the cheaper tier; see groq.com/pricing). | Pay as you go, Nova-3 roughly $0.0048-0.0092 per minute depending on streaming/multilingual and promotions. |
| English + Hindi | Whisper supports both (Hindi accuracy lower than English; fictional-clip test needed). | Nova-3 Multilingual lists Hindi with code-switching; no Hindi numeral formatting. |
| Audio retention / training | Default: no retention of inference data; kept only for batch files (30 days unless deleted) or abuse/failure investigation. Zero Data Retention option exists; eligibility on free plan unconfirmed. No training on customer data stated. | Default: requests join the Model Improvement Program (audio can be used for training). Opt out with `mip_opt_out=true`; opted-out content kept only for processing. Must be set on every request. |
| Fit | Already the repo's Groq-only, free-tier-only rule for background agents (AGENTS.md); one vendor, simple REST. | Higher quality streaming and Hindi, but default training use needs a per-request opt-out and the credit is finite. |

## Recommendation
Groq `whisper-large-v3-turbo` (file upload, not streaming). It is free, retains nothing by default, and matches the existing free-tier-only policy. Build behind the fake-transcriber adapter; call from an Edge Function with the key stored via `create_edge_function_secret` once the founder supplies it through the secure form. Add retry on 429 with `retry-after`.

## Fallback
Deepgram Nova-3 Multilingual with `mip_opt_out=true` on every request, used if Groq's free Whisper quota is cut below pilot needs or Hindi accuracy fails the fictional-clip test. Uses the $200 credit, then paid (needs founder payment details, so only on approval).

## Sources
- Groq rate limits: https://console.groq.com/docs/rate-limits
- Groq pricing: https://groq.com/pricing
- Groq free-tier summaries: https://dev.to/unicodefawn/free-speech-to-text-and-text-to-speech-api-quotas-oct-2026-with-the-catches-17hg , https://spokenly.app/blog/free-speech-to-text-apis , https://aiforgeguide.com/groq-api-free-tier/
- Deepgram pricing: https://deepgram.com/pricing
- Deepgram summaries: https://www.gladia.io/blog/deepgram-pricing , https://telenow.ai/blog/deepgram-speech-to-text-models-benchmarks-pricing-and-when-to-use-it/ , https://costbench.com/software/ai-transcription-apis/deepgram/
