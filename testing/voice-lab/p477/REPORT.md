# P477: independent review of the Voice lab's server, round two, 30 Dec 2026

## Last word, on fc6569c08 (this part wins over all below)
**FUNCTION: INSTALL on fc6569c08**, verify_jwt ON. No blocking point is left on the server. Read: the whole difference 802acae78 to fc6569c08 under `supabase` (6 files).
- **Bundle** (esbuild 0.25.10, command in `coach-v6/LANES.md` line 57): 212,957 bytes, no import left, sha256 `ee90929876e9759ad1dfc3e5ca2b884e5965944e53d2f1bf6654b96fc5943c6d`. P469's whole probe ran on this bundle: 0 failed.
- **Joined names, the blocking point: repaired.** 14,400 joined words (10 names, 12 words or digits around them, Latin, Hindi, Bengali, Tamil), each with only the names in it on the list: none left. The six cases below are hidden in the words, subject, class, ages and skills. An AI that writes a listed name joined is refused (NAME).
- **Quotes and words:** 1500 random texts, 7103 sentences, 5786 quotes given back: each exactly the founder's own words at its place. No word is lost that was not left out before (a "sentence" of one single letter). 1500 texts without a joined name go out exactly as before; "admiral", "from", "iPad", "McDonald" untouched.
- **Which child:** "TeamMira" is not taken for Mira, "MiraKabir" is given to nobody, "Mira2" is Mira.
- **My rows 1 to 3: repaired.** Keys inside a good answer: hidden for all 7 engines, also when the setting ends with a line end. Slowest prompt or words of 5900 letters now 0.36 s (was 1.5 s).
- `tests/voice-lab` and `tests/v66-ai-services.test.ts`: 1056 of 1056; `deno check`: clean.

**Not blocking, for the list:** a name joined in the same small or the same capital letters (`teammira`, `TEAMMIRA`) still goes to the AI. A search inside words would also hit "admiral". The prompt field says so; **"My inputs" does not**: it promises "hides the names before an AI is asked" without the exception. Add there: "A name written inside another word in the same letters is not found." Row 4 below (one real 3-minute call to Cloudflare) stays open.

**NOT RUN:** the hosted function, a real sign-in, real services, phones; the page changes of P487 and the other lanes in fc6569c08 were not reviewed by me.

---
Earlier rounds, kept as they were:

Read: `feat/voice-lab` d4045d139 (server diff from ae8da272d, then the whole function). No product file changed, nothing installed, no AI service asked. Invented names, sound and keys. Robot-tested only.

**FUNCTION: CHANGES (corrected 30 Dec, after P485's finding; my first word was INSTALL, and that was wrong).** One blocking point, below. When it is repaired: install with verify_jwt ON. If the line in `_shared/voice-lab/contract.ts` changes (P482), make the bundle again from that commit: its sha256 will differ.

## Blocking
| Where | What | Seen |
|---|---|---|
| `_shared/voice-lab/check.ts` `readyFor` | A listed name joined to another word goes to the AI unhidden, in the words, subject, class, ages and skills. ORDER section 6: names are hidden before any text goes to an AI. The cuts stand in `prompt.ts` only | List "Mira", "Kabir": `TeamMira`, `MiraShah`, `MIRAShah`, `KABIRcoach`, `coachKabir`, `मीराKabir` all leave as typed. Hidden: `Mira2`, `2Mira`, `team_mira` |

**Why I missed it:** my list held "Mira Shah" as well, so MiraShah was found as that name. "Joined names: none left" was not proven by it.
**The repair must keep:** each quote still the exact piece of the founder's own words (`words.slice(from, to)`), so no added space may move the places; "admiral" and "from" untouched.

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
| Names | Latin and Hindi letters, accents, invisible letters, dots between, endings, names in every input field: none left. NOT joined names: see Blocking. Sentences in Urdu letters are held back whole |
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
The hosted function, a real sign-in through the gateway, real services, phones, the page beyond the part below.

## P482's repairs, d4045d139 to 802acae78 (`admin`, `supabase`): right, no blocking point
- **B1:** the sentences now say that our server gets the words and the inputs, hides the names before an AI is asked, and keeps nothing. True once the blocking point above is repaired.
- **B2:** the only two ways by which names reach our server (a feedback run, saving a prompt) both ask `namesFault()` first; a faulty list comes back after a reload with its fault. The fixed rules still run on the phone.
- **MIC_BUSY:** three browser faults, own sentence, in the phone's list; leaving the tab still wins.
- Run on 802acae78: browser tests feedback-prompt, feedback, page, record: 96 of 96; `tests/voice-lab`: 694 of 694; the built page files are the same when built again.
