# P469: independent review of the Voice lab, part one (server and database), 30 Dec 2026

Read: `feat/voice-lab` 6e823de7a. No product code was changed; nothing was installed; no AI service was asked. On the hosted project only: list of functions, public sign-in keys, and OPTIONS and unsigned POST to `review-words` and `week-read`.

**Verdict: database INSTALL. Server function CHANGES: one blocking point, in `prompt.ts` (P468 is changing it). The rest of the server may be installed as it is.**

## Findings
| # | Blocking | Where | What | How to see it |
|---|---|---|---|---|
| 1 | YES | `supabase/functions/voice-lab/prompt.ts:40` (`mayUsePrompt`), used by `handler.ts:37` | A prompt with a listed name is SAVED in the database, and may be sent, when the name is in Urdu letters (میرا), in an address or e-mail, or joined (MiraShah). ORDER section 6: "refused if it holds a name from my list"; CONTRACT section 5 (b), (c), (d); VL-E-10 | `server.deno.ts`, the four lines "prompt with a listed name ... SAVED" |
| 2 | no, settle at the installation | `voice-lab/index.ts:1` | The comment says verify_jwt must be false. It need not be: see below. Correct the comment | live answers of the gateway |
| 3 | no | `voice-lab/handler.ts:58-61` | Length is judged by the file's last head, format by the first text "fmt ". A made-up file with two heads passes 120 s to the 30 s engine (Sarvam, paid by the minute). Only an admin can do it. Repair: `lookAtSound(plain)` for the length | "a file with a false head": it was sent |
| 4 | no | `voice-lab/counted.ts:19` | `withoutSecrets` misses a key that a service repeats with JSON escapes (`\\/`). Matters only for a key with "/" in it | "a key written with escapes" |
| 5 | no, watch | `voice-lab/handler.ts:58-63` | 180 s to Cloudflare: 7.7 MB body, about 0.25 s of our own work, 214 MB held by the whole probe process after many runs. If the host's limit is near that, a 3-minute recording may be cut off (546, page says SLOW). The one real call of 3 minutes in the contract must be made before Cloudflare is called Ready for 3 minutes | last note of the probe; NOT RUN on the host |

## verify_jwt: install with it ON (true, the default)
The gateway lets the browser's OPTIONS through to the function (200, our own headers). It answers a missing or false sign-in itself with 401 and `access-control-allow-origin: *`, which `admin/voice-lab/ask.ts` reads as SIGN_IN. `week-read` and `review-words` run this way today. Nothing on the page breaks. Difference: such a 401 has the gateway's code, not `SIGN_IN`; the page allows for that. The function still asks Auth and the admin rule itself, and must: the gateway also lets the public key pass. NOT RUN: a real founder sign-in through the gateway to voice-lab.

## What held
- **Database** (`db.sh`, PostgreSQL 16, real earlier migrations, 44 checks, 0 failed): every role but the owner on every table, column, sequence and function; coach, visitor and founder directly; the server's role for somebody who is no admin; applied twice without a difference; way back gives the very same structure; 50 at once for the last request give 1, for a new day 20; version names, the 50th version, delete against choose in both orders; a refused save leaves its text out of the log. Also applied twice and taken back on all 283 SQL files of the repository in live order (`testing/v6/p318/pg.sh`; one older file, 202612291000, did not apply there: not of this change).
- **Server** (`server.deno.ts`, the real `index.ts` in Deno 2.9.10 without network, 275 checks, 0 failed): 8 doors by 7 kinds of wrong visitor and 6 broken checks, nothing counted or sent; 21st request; two for the last one; count away or odd, nothing leaves; full, broken and silent services stay counted; second question counted; every key and account number repeated by a service is hidden; names in every field stay here, in Latin and Hindi letters; the database gets person and service only; shown is sent; limits of sizes and forms; each missing setting; no log line.
- **Live app** (`live-bytes.sh`): 540 combinations of services, answers and languages, old and new `services.ts`: same requests byte for byte, same results.
- The builders' tests and `tests/v66-ai-services.test.ts`: 616 passed, that file unchanged.

## NOT RUN
The line check `_shared/voice-lab/check.ts` was read, and tried only through full runs; its rules line by line belong to part two with P468's hand-in. PostgREST itself; the hosted function; real services; phones; the page.

## Run again
`bash testing/voice-lab/p469/db.sh` (as root, 12 s) · `bash testing/voice-lab/p469/live-bytes.sh` · `deno run --allow-env --allow-read --allow-sys --no-lock --no-check testing/voice-lab/p469/server.deno.ts` (40 s; Deno from `npm i deno` in a folder outside the repository)
