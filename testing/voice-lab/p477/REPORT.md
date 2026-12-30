# P477: independent review of the Voice lab's server, round two, 30 Dec 2026

Read: `feat/voice-lab` d4045d139 (server diff from ae8da272d, then the whole function). No product file changed, nothing installed, no AI service asked. Invented names, sound and keys. Robot-tested only.

**FUNCTION: INSTALL on d4045d139.** No blocking point. Install with verify_jwt ON. If the line in `_shared/voice-lab/contract.ts` changes (P482), make the bundle again from that commit: its sha256 will differ.

## Not blocking
| # | Where | What | Repair |
|---|---|---|---|
| 1 | `counted.ts:58` | Keys are taken out of `raw`, but the untouched answer is handed on. If a service put our key INSIDE a well-formed answer, it would reach the browser in a feedback line, a dropped line or a transcript (seen with all 7 engines and invented answers). **This is an exception to "the key is never shown"**: judged not blocking because the service would have to write our request header into the model's own words, and only the signed-in admin would see it | Before MERGE: clean once and hand on the cleaned text; a test with a good answer that holds the key, for feedback and transcribe |
| 2 | `counted.ts` `withoutSecrets` | A setting saved with a line end or a space still works as a key (the header drops it), but is then not recognised when a service repeats it | With 1: trim the settings when they are read |
| 3 | `prompt.ts` `mayUsePrompt`, run twice for each feedback | A prompt of 8000 letters built to be slow (`aक1` repeated), with 30 names: 1.5 s of our own work here; the host allows 2 s of processor time. The original prompt: 0.04 s | Check once, in the handler only |
| 4 | `handler.ts` transcribe | 180 s to Cloudflare: 7.7 MB body, about 0.3 s of work, about 220 MB for the whole probe process. Whether the host allows it is unknown | One real 3-minute call after the installation, before it is called Ready for 3 minutes |

Known limits stay as P473 and P474 wrote them (a name glued on in small letters, bare links with rare endings).

## The six repairs since ae8da272d: right
Links, joined names, the refusal's sentence, keys written with escapes, one length for a WAV with two heads. P469's two open notes now read "hidden" and "TOO_LONG".

## What held
| Question | Evidence |
|---|---|
| Only an Admin | 8 doors by 7 wrong visitors and 6 broken checks: refused, nothing counted or sent |
| Keys in error answers | 4 keys and account numbers, 6 ways of writing (plain, `\/`, `\u`, capitals, one letter, JSON in JSON), 7 engines, 3 statuses: none readable, also after undoing the escapes |
| Names | Latin and Hindi letters, accents, invisible letters, dots between, endings, joined names, names in every input field: none left. Sentences in Urdu letters are held back whole |
| Nothing kept or logged | No log line in any probe; the count gets person and service only |
| The count | 60 calls at once by 7 engines: 20 leave, 40 LIMIT. In PostgreSQL 16, 50 at once for the last request: 1 |
| Faults | 18 odd answers, cut streams, HTML and empty answers, by 7 engines: a plain code, no crash. A silent service: SLOW after 37 s |
| Shown is sent | 3 engines, 3 prompts, 5 outcomes: body, method and address equal to the caught call; an edited prompt goes out letter by letter |
| Sound | 500 broken WAV heads: none crashed, none over the 30 s limit was sent |
| SQL and code | The file is unchanged since it was applied; names, arguments, refusal codes and answer shapes were compared with `deps.ts` and `handler.ts`: they fit. The hosted copy was not read again; P470's md5 record stands |

## Runs
- `tests/voice-lab` and `tests/v66-ai-services.test.ts`: 722 of 722. P469's `server.deno.ts`: 0 failed; `db.sh`: 44 checks, 0 failed; `live-bytes.sh`: 540 combinations, 0 different. `deno check` of `index.ts`: clean.
- **Bundle**, by the command in `docs/product/coach-v6/LANES.md` line 57 (esbuild 0.25.10): 210,185 bytes, no import left, sha256 `9eb7d613ed2edb28e1f5b71d0546715ec8b81cf9440ecd6a8b2098baa2d655e6`. Started in Deno 2.9.10 with a stand-in for Auth and database: OPTIONS 200, GET 405, no sign-in 401, coach 403, founder 200 with the list. P469's whole probe on the bundle itself: 0 failed.

## NOT RUN
The hosted function, a real sign-in through the gateway, real services, phones, the page. P482's repairs (B1, B2, MIC_BUSY) were not there yet: a second look follows when the commit comes.
