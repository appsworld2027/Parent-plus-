# Voice lab: the contract for the two builders

Status: DRAFT by P458, 30 Dec 2026, from [ORDER.md](ORDER.md). What must be true: [ACCEPTANCE.md](ACCEPTANCE.md). Types, error words and limits: `supabase/functions/_shared/voice-lab/contract.ts` and `admin/voice-lab/tab.ts`; where this text and those files differ, the files win. TO CONFIRM = P457's helper is checking the fact; build so that only one constant or one file changes.

## 1. Screens (one page, `/admin/voice.html`)
| Screen | Holds | Lane |
|---|---|---|
| Sign in | As the Courses page, with "Forgot password?"; not an admin: refused, nothing loaded | B |
| Top | Name, links Wording / Courses / Voice lab, Sign out; notice "Adults' voices and invented names only"; my inputs (closed after first use); requests left today per service | B |
| a Recording | Recorder choice, Record / Pause / Stop, level, "Use a sound file", recordings with play, quality report, delete; "Compare recorders" | B |
| b Live transcript | Engine choice with status and privacy label, live words, final beside live, "Run all", what was really said | B |
| c Review | Play with the words following, speed, correct, undo, give a line to a child, letters | B |
| d Doubtful words | Marked transcript, list with reasons, strictness, how well the marking did | B |
| e AI feedback | Providers, results side by side, "See what was sent", prompt editor and versions, rating | C |
| Results | All runs, CSV, "Save as my choice", Delete one / Delete all | B |

## 2. Files: one owner each (split for five builders, P457, 30 Dec 2026)
In ACCEPTANCE.md lane B = B1, B2, B3 and lane C = C1, C2: the owner of a row is the owner of its file here.

| File | Owner |
|---|---|
| `public/admin/voice.html` (markup, look, no script inside); `admin/voice-lab/main.ts` (start, tabs), `session.ts`, `ask.ts` (Lab.ask), `store.ts` (IndexedDB), `results.ts`, `inputs.ts`, `ui.ts` (small shared parts: button, card, status label) | B1 page |
| `admin/voice-lab/record/`: `list.ts`, `standard.ts`, `focus.ts`, `raw.ts`, `tap.ts` (worklet), `quality.ts`, `file.ts`, `tab.ts` | B1 |
| `scripts/build-voice-lab.mjs`; the built files `public/admin/voice/{page,worker,tap}.js`; `vercel.json`, `tests/vercel-headers.test.ts` (new tests only); the link "Voice lab" in `public/admin/index.html` and `courses.html`; `package.json` if needed | B1 |
| `playwright.voice-lab.config.ts`, `testing/voice-lab/support/*` (invented sound, stand-in server, sign-in), `testing/voice-lab/{page,record,results,access}*.spec.ts`; `tests/voice-lab/page-*.test.ts` | B1 |
| `admin/voice-lab/hear/`: `list.ts`, `shruti.ts`, `indic.ts`, `browser.ts`, `cloud.ts` (a Transcriber for every cloud option the server lists), `worker.ts`, `model.ts` (download, hash), `score.ts`, `tab.ts`; `public/admin/voice/needle/*` (the maker's engine, unchanged, with LICENSE and NOTICE) | B2 words |
| `tests/voice-lab/hear-*.test.ts`, `testing/voice-lab/hear*.spec.ts` | B2 |
| `admin/voice-lab/review/{tab,letters}.ts`; `admin/voice-lab/doubt/{tab,doubts}.ts`; `supabase/functions/review-words/ears.ts`: only the word `export` before `places`, `wordsOf`, `sounds` | B3 review |
| `tests/voice-lab/{review,doubt}-*.test.ts`, `testing/voice-lab/{review,doubt}*.spec.ts` | B3 |
| `supabase/functions/voice-lab/`: `index.ts`, `handler.ts`, `deps.ts`, `counted.ts`, `hear/{list,cloudflare,groq,sarvam}.ts`; `supabase/functions/_shared/review/services.ts` (one optional last argument, section 5); `supabase/candidates/202612301000_voice_lab.sql` and `.down.txt`; its part of `docs/engineering/DATABASE_CHANGES.md` | C1 server |
| `tests/voice-lab/{server,db}-*.test.ts` | C1 |
| `supabase/functions/voice-lab/prompt.ts`, `feedback/{list,run,cloudflare,groq,groq-small}.ts`; `supabase/functions/_shared/voice-lab/check.ts` (drops lines, used by the server and by `rules.ts`); `admin/voice-lab/feedback/`: `tab.ts`, `sent.ts`, `prompts.ts`, `rules.ts` | C2 feedback |
| `tests/voice-lab/feedback-*.test.ts`, `testing/voice-lab/feedback*.spec.ts` | C2 |
| `contract.ts`, `admin/voice-lab/tab.ts`, this folder's documents, `docs/quality/TRACEABILITY.csv`, `tests/voice-lab/contract.test.ts`, SESSION_STATE.md | P457; a builder asks for a change |

A new provider is one new file and one line in its `list.ts`.
**Seams.** Each `tab.ts` exports the name its placeholder has now (`recordTab`, `liveTab`, `reviewTab`, `doubtTab`, `feedbackTab`); `main.ts` imports these. C2 exports `feedbackOptions(env)`, `ORIGINAL` (the instruction) and `mayUsePrompt(instruction, names): string[]` (the words to take out) from `feedback/list.ts` and `prompt.ts`, and `runFeedback(request: FeedbackRequest, d: { env: Env; ask: Fetch; sent: Sent[]; signal: AbortSignal }): Promise<Result<Feedback>>` from `feedback/run.ts`; C1's handler calls them, after its own checks, with `ask` = the counted fetch, which also fills `sent`. B2 exports `transcribers(lab): Promise<Transcriber[]>` from `hear/list.ts`, B1 `recorders: Recorder[]` from `record/list.ts`, C2 `feedbackProviders(lab): Promise<FeedbackProvider[]>` from `admin/voice-lab/feedback/tab.ts`; results.ts uses the three.
**Built files:** only B1 and the joiner commit them; every other lane builds for its own tests and leaves them out of its commits.

## 3. How the page gets shared code
- Page source is TypeScript in `admin/voice-lab/`, outside `src`, so the app's own tests, first download and screens never see it. `scripts/build-voice-lab.mjs` bundles `main.ts`, `hear/worker.ts` and `record/tap.ts` with **rolldown**, which is already installed through vitest (no new package), into `public/admin/voice/page.js`, `worker.js`, `tap.js`. Not minified, so a person can read them.
- It imports `contract.ts`, `names.ts`, `compare` of `ears.ts` and `config/public-client.json` directly: no second copy. Tried by P458: 121 KB, the same bytes twice, and no service address or key name in it, because the unused service calls fall away.
- The script exports `build(): Promise<Record<string, string>>`. `tests/voice-lab/page-built.test.ts` builds in memory and compares with the committed files byte for byte; the same test looks for `api.groq.com`, `api.cloudflare.com`, `api.sarvam.ai`, `_API_KEY`, `_API_TOKEN` and finds none.
- Built files are never merged by hand: after joining the parent, run the script and commit. Lane C does not commit them on its own branch.

## 4. The server function `voice-lab`
Address `<supabaseUrl>/functions/v1/voice-lab/<do>`, always POST, with `apikey` and `Authorization: Bearer <session>`. Request and answer types: `Requests` and `Answers` in `contract.ts`.

| do | Sends | Gets (`Result<...>`) | Uses a request |
|---|---|---|---|
| `options` | `{}` | cloud options with status, left, day, original instruction | no |
| `transcribe` | form: engine, language, sound (one WAV) | `Transcript` | yes |
| `feedback` | engine, words, inputs, instruction or null | `Feedback` with `sent` | yes |
| `prompts` / `prompt-save` / `prompt-delete` | `{}` / name, instruction, names / id | versions / version / id | no |
| `choice` / `choice-save` | `{}` / `Choice` | the newest choice or null / the choice | no |

- Every answer is `{ok: true, ...}` with 200, or `{ok: false, code, ...}` with the status of `LAB_ERRORS`. `Cache-Control: no-store`; the cross-origin headers of `http.ts`. Never the service's own words in an error, except in `sent[].raw`.
- What the gateway itself answers has no code. The page reads 401 as SIGN_IN, 504 and 546 as SLOW, 404 and the rest as PROVIDER, no answer as OFFLINE when the phone is offline, else SLOW after `LAB.pageMs`.
- **Order inside, nothing skipped:** method, session (`/auth/v1/user`), admin (`library_admin_check` asked with the caller's own session, the same rule as the other Admin pages), form of the request, key and no-storage promise, our own checks (sound, silence, names), count, call. A check that cannot be made: UNAVAILABLE, nothing leaves.
- Reuse `parse`, `readForm`, `isText`, `isList`, `need` of `http.ts` and `lookAtSound`, `withoutTags`, `withoutSilence`, `cleanWords` of `sound.ts`. `createHandler` is not used: it knows coaches and academies.
- **Settings:** `CLOUDFLARE_*` and `GROQ_*` with `mayAsk` of `services.ts`, so a key without the confirmed no-storage promise is NEEDS_KEY. New, not set: `SARVAM_API_KEY`, `SARVAM_ZDR_CONFIRMED`. A preview without keys still opens; cloud options then say "Needs key" and phone options work.
- No `console`, no storage call. Nothing of a request goes to the database except section 6.

## 5. Counting, services, prompt
- **One request = one call that leaves our server for that service.** `counted.ts` gives `services.ts` a `fetch` that first calls `voice_lab_use(service)`, and only then sends. So the second question for Urdu letters counts too, and no call can go uncounted. Refused: nothing is sent, code LIMIT. A call that fails stays counted.
- "Run all" and the comparison of two listeners send one `transcribe` per engine: each costs one at its own service. Speech and feedback of one service share its 20. The day is UTC and ends at 5:30 in the morning in India; the page says so. The 20 are for the whole lab, not for each admin.
- `services.ts` changes only by an optional last argument `more: { model?: string; wordTimes?: boolean } = {}` for `hear`, `hearHindi`, `think`. Without it the bytes sent are as today; `tests/v66-ai-services.test.ts` stays unchanged and green. The live functions are not deployed again for this.
- A listener's own score drops nothing: pass `noSpeech` and `sure` as null to `cleanWords`, as `ears.ts` does. The comparison runs on the device with `compare`, so phone engines and cloud engines are treated alike.
- **The prompt shown is the prompt sent.** The same wrapping `fetch` keeps `init.body`, the text handed on, and the raw answer, in `Sent`. The test catches the call at the far end and demands `caught.method === sent.method`, `caught.body === sent.body` and the same address once the account number is replaced by "…". It also holds for a failed run. The page shows `sent[].body` as text and a readable form made from that same text, never from its own inputs.
- **Request to an AI:** `system` = the instruction exactly as typed; `user` = JSON of subject, class, ages, skills, language and `readMaterial(...).sent`, each passed through one `disguise(names)`. The recorded address, body and answer form are what the service gets; the names list never is.
- **An edited prompt** with a listed name is refused (NAME_IN_PROMPT with the words), not changed silently, or "shown = sent" would be half true. Refused: `hide(instruction)` gives a label whose `who.listed` is true and whose word does not stand in the original instruction, spelled the same. So a child called May does not block the original's "may". Checked at `feedback` and at `prompt-save`, also for the version's name.
- **Lines:** every line, also "next step" and "not sure about", needs a `quote` that `readMaterial(...).find()` finds; else it goes to `dropped` with a reason of `DROPS`. A child's line also needs `standing(...)` other than "ask". Sentences with harm in them, or orders to an AI, are kept back as in the live app and listed in `withheld`.

## 6. Database `202612301000_voice_lab.sql` (additions only)
| Table | Columns |
|---|---|
| `voice_lab_uses` | `day date`, `service text` in the three, `n int` 1 to 20, key (day, service) |
| `voice_lab_prompts` | `id uuid`, `name text` to 60, unique without regard to capitals, `instruction text` to 8000, `made_by uuid` (set null), `at` |
| `voice_lab_choices` | `id bigint identity`, the five ids of `Choice`, `prompt uuid` references prompts, `made_by`, `at`; a new row each time, the newest counts |

Functions, all `security definer`, `search_path = ''`: `voice_lab_use(p_user, p_service)` gives what is left, `voice_lab_state()` (left and day), `voice_lab_prompt_list()`, `voice_lab_prompt_save(p_user, p_name, p_instruction)`, `voice_lab_prompt_delete(p_id)`, `voice_lab_choice_read()`, `voice_lab_choice_save(p_user, ...)`.
- Count in one statement: `insert ... on conflict (day, service) do update set n = n + 1 where n < 20 returning n`; no row back means P0409, hint `limit`. Two calls at once cannot both take the last one.
- Row security on, no policy; everything revoked from public, anon, authenticated and service_role on the tables; the functions may be run by **service_role only**, so nobody can save a prompt past the name check. Functions with `p_user` look in `coach_private.provider_admins` once more.
- Lengths are checked before the insert with an own message: a broken table rule would write the row into the database log. The names list is never an argument of any database function, so the database cannot store or log it.
- Refusals: P0409 with hint `limit`, `taken`, `in-use`, `many`; P0002 gone; 42501 not an admin.

## 7. Security header
Live, 30 Dec 2026: `/admin/courses.html` matches both `/(.*)` and `/admin(.*)`; the browser gets **one** policy, that of the **later** rule. So no exclusion is needed: the new rules stand after `/admin(.*)`, which stays as it is.
- `/admin/voice.html` and `/admin/voice/worker.js`, both with exactly:
`default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self'; media-src blob:; worker-src 'self'; connect-src 'self' https://zcgcnycnanqkbdlwojln.supabase.co https://huggingface.co https://*.hf.co; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
- The worker file needs it too: a worker obeys the header of its own file. Tried by P458 in Chromium: under the strict header WebAssembly in the worker is refused, under this one it runs; the sound worklet and playback work; `eval` and other addresses stay refused.
- `https://*.hf.co`: where the maker's download is redirected, TO CONFIRM. If the models are kept at our own address, both outside addresses go.
- Programs come only from our address. Only data (model, WebAssembly) may come from the maker, at a fixed version, and is used after its SHA-256 matches the one in `list.ts`.
- Tests: the exact text for both sources; their place after `/admin(.*)`; `/admin(.*)` unchanged. After the preview: ask for the header with `curl -I`.

## 8. Sound
- **Format on the phone:** plain samples (16 bit, 16 kHz, one channel) from an AudioWorklet, one database row every 2 seconds, never a MediaRecorder file cut in pieces: such pieces join differently in Safari and Chrome, while samples join anywhere and the WAV header is written when read. A crash loses at most the open 2 seconds.
- `standard` asks for `{audio: true}` as the coach app does; `focus` for voiceIsolation, noiseSuppression, autoGainControl, echoCancellation; `raw` for all of them off. What the phone switched on is read from `track.getSettings()`.
- From `src/voice/Recorder.tsx` keep the lessons, not the file (it brings React Native): a microphone muted for 2 seconds was taken by a call; give the microphone back when the page is left while the browser asks.
- A sound file is decoded on the phone and becomes the same WAV; over 180 seconds: TOO_LONG, and nothing is cut silently.
- 180 seconds are 5.76 MB, limit 6.0 MB. Whether Cloudflare takes that at once (7.7 MB as text) and whether the function's memory and time allow it: TO CONFIRM. If not, that option gets `mostSeconds`. Sarvam's longest sound for a direct answer: TO CONFIRM, same field.

## 9. Doubtful words (on the device, `doubts.ts`, a plain function)
`mark(main, others, quality, names, strictness 1 to 5, scoreTrusted): Marked[]`.
- `places` on `sounds` finds words the other engine did not hear alike: HEARD_DIFFERENTLY, with its wording. No other engine: every word doubtful with ONE_LISTENER, shown as one banner and not as a page of underlines.
- LOW_SCORE only where `scoreTrusted` is true. Whisper's score is shown as "not trusted" and changes nothing.
- NEAR_NAME: sounds like a listed name but is not spelled so. LOUD_NOISE: the word stands in `quality.loudAt`; together with another reason its state is `noisy`.
- Strictness moves the limits for score and noise, and from which step two spellings that sound alike count as different. It never hides HEARD_DIFFERENTLY.

## 10. Decisions
1. Tab e of the page is lane C's: it belongs to the lane that knows prompts. The placeholder lets B build at once.
2. One `transcribe` per engine instead of one call for two listeners: one meaning of "request", and one failure never stops the other.
3. Day in UTC, limit for the whole lab: the services' free limits belong to the app, not to a person.
4. No on/off switch on the server: admins only, 20 a day, and keys that need their own confirmation are enough.
5. "Needs key" also stands for a key whose no-storage promise is not confirmed; the reason says which.
6. Choices are added, never overwritten; deleting a prompt version in use is refused.
7. "Hindi / English letters" changes Hindi letters into English ones and back to the original word. Words an engine wrote in English letters stay; the page says so.
8. The store is not divided by account: the page says that recordings stay on this device after sign-out, beside Delete all.
9. The rating note is not sent anywhere.
10. The lab uses the shared name hiding as it is, with its known gap (QA-DEF-15099); a repair there reaches the lab with the next build.
11. Tapping a word uses the engine's time where it gives one, else an estimate, marked as such.

## 11. Engines: what the makers' own pages say (P457's helper, 30 Dec 2026)
Nothing was run yet; "their figure" = the maker's claim. Tests never download live: Hugging Face refused our cloud address several times (429); use a recorded or small invented file, and one real download by hand.

| Engine | Facts to build with | Decision |
|---|---|---|
| **Shruti** (B2) | Cactus "needle" WebAssembly engine, as in the maker's demo. Model `https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact`, 29,546,527 bytes, sha256 `b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065`, redirected to `us.aws.cdn.hf.co` (inside `*.hf.co`), readable from another address. Engine `needle.js` 62,082 bytes `a675c66f506a1b6f922d852c0cc0b82a843ce9d0fab6a80a408106f516df126f`, `needle.wasm` 929,785 bytes `a6f87da3e7a9e83c13982979f115cf0afa4b1a63641e58f31aa87dec8afd13d2`, from github.com/udgamlabs/shruti `examples/browser/needle/`; example worker beside it. In: 16 kHz mono Float32. One thread, 88 MiB at the start. `needle_transcribe(pcm, n, language or null, keywords, word_timestamps, out, cap)`: pass 1 for times; `needle_stream_transcribe_process/_stop` for live words (about 1 s at a time, `words` and `pending`). Keywords = names, one a line. Words come with start, end, probability. Hindi in Hindi letters, English in English letters, no stops. Apache-2.0, keep NOTICE | The first engine. The two engine files stand at our address, the model comes from the maker. `scoreTrusted: true`, with "not measured by us yet" on the page. Its ONNX form is not used: about 1 GB of memory, no live words, names or scores |
| **IndicConformer Hindi** (B2) | 137 MB, onnxruntime-web 1.31.1. Hop, pre-emphasis and normalisation of the sound are not stated by the maker; no English letters in its vocabulary; licence said as Apache-2.0 by the repack and MIT upstream | Last, and at most one attempt: offered only if it really runs in Chromium AND repeats known words of a reference recording. Else listed as "Not on this phone" with exactly these reasons |
| **Browser's speech service** (B2) | Chrome on Android: works, cannot promise to stay on the phone. iPhone: `webkitSpeechRecognition`. Microphone only: it cannot hear a saved recording or a file | "Sound may leave this phone"; live only; in "Run all" it says why it cannot take part. Recording at the same time may fail: say so |
| **Groq** (C1, C2) | whisper-large-v3 and -turbo: each 100 requests a day and 10 a minute for the whole account, shared with the live app; `verbose_json` gives word times, no word score. Text: `openai/gpt-oss-120b`, `openai/gpt-oss-20b` | `groq-small` = `openai/gpt-oss-20b` |
| **Cloudflare** (C1, C2) | 10,000 neurons free a day, new at 00:00 UTC, then calls fail, never a bill on the free plan. Speech 46.63 neurons a minute; a feedback about 40. Word times, no word score. Longest sound: TO CONFIRM by one real call of 3 minutes after deployment | Until then `mostSeconds` stays out only if the call passes |
| **Sarvam** (C1) | `POST https://api.sarvam.ai/speech-to-text`, form `file, model=saaras:v4, mode=codemix, language_code, timestamp_granularity=word`, header `api-subscription-key`; answer `transcript, language_code, words:[{text,start,end}]`; at most 30 s a request; INR 0.49 a minute after INR 100 free | `mostSeconds: 30`, "Needs key", cost said as "paid after a small free credit" |

No Whisper and no Sarvam gives a score for a word. `score` stays null there.
