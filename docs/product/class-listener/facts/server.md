# Class listener: facts, server (31 Dec 2026, read by an agent; UNVERIFIED means what it says)

**Bottom line**
- Transcription for "Compare" needs no server change.
- The a-f summary cannot pass honestly without one. The smallest addition is one new door in `voice-lab`, no SQL.

Paths: VL = `supabase/functions/voice-lab/`, SH = `supabase/functions/_shared/voice-lab/`, RV = `supabase/functions/_shared/review/`.

## Hosted state (read back with the Supabase tool)
- Project `zcgcnycnanqkbdlwojln`, function `voice-lab`: ACTIVE, version 1, `verify_jwt` true. Its body is one import of `raw.githubusercontent.com/.../5abcc0d0a.../supabase/functions/voice-lab/index.ts`.
- `git diff 5abcc0d0a..HEAD` over VL and all of `_shared` is empty, so the code below is what is live.

## Doors (SH/contract.ts:12-14)
- `POST {url}/functions/v1/voice-lab/<door>`, headers `apikey` and `Authorization: Bearer`.
- The 8 doors: options, transcribe, feedback, prompts, prompt-save, prompt-delete, choice, choice-save. "hear" is the door `transcribe`.
- Order: method, sign-in, admin, form, key, own checks, count, call (VL/handler.ts:2, 87-90).

**transcribe** (handler.ts:53-67)
- Multipart with exactly three fields: `engine`, `language` (auto/en/hi/hinglish), `sound`. An extra field gives INVALID.
- Sound must be a WAV, PCM16, mono, 16 kHz, at most 6,000,000 bytes and 180 s (+0.5). Saaras: 30 s. **m4a/AAC gives NOT_SOUND**, so the phone must decode and cut the piece itself.
- Silences over a second are removed before sending; times are mapped back (handler.ts:63-65).
- Engines: `cloudflare-whisper`, `groq-whisper`, `groq-whisper-turbo`, `sarvam-saaras` (VL/hear/*.ts).
- Answer: `{ok, engine, text, pieces[{from,to,text}], words[{text,from,to,timed,score:null}], ms, left}`.

**feedback** (handler.ts:68-77)
- JSON: `{engine, words, instruction|null, inputs{subject, className, ages, names[], skills[], language}}`.
- Limits (contract.ts:17-24): words 6,000 letters, instruction 8,000, names 30 × 40, skills 20 × 80, other inputs 80 letters. Body at most 100,000 letters.
- Engines: `cloudflare-feedback`, `groq-feedback`, `groq-small-feedback`.
- Answer: five parts `coach, parent, children, next, unsure`, each line `{text, quote, from, to, child}`, plus `dropped`, `withheld`, `labels`, `sent`, `ms`, `left`. `sent` is the exact body for the prompt view.

**Failures:** `{ok:false, code, left?, sent?, words?}`; codes at contract.ts:27-58.

**Time limits:** server 60 s / 40 s / 10 s (transcribe / feedback / other), page 65 / 45 / 12 s (contract.ts:21).

## Admin check and daily limit
- Token to `/auth/v1/user`, then RPC `library_admin_check` with the caller's own token (VL/deps.ts:29-33). `voice_lab_use` checks `coach_private.provider_admins` again (SQL:28-31, 40).
- Whether the founder's account is in that table is NOT RUN; SESSION_STATE NOW says so too.
- **20 requests per service per UTC day, for the whole lab.** Speech and feedback share the 20. Reset is 05:30 India time.
- Counted before each outgoing call; failed calls stay counted. Hindi written in Urdu letters causes a second counted call (VL/hear/groq.ts:5-9).
- 20 is hard-coded in contract.ts:20 and in the SQL (lines 11, 33, 42), so raising it needs SQL.

## Prompt: who builds it?
- The caller may replace the **system** text. The server always builds the **user** JSON, the JSON schema and the token limit (VL/prompt.ts:33-36): 2,400 tokens, or 3,600 when words exceed 600 letters.
- Several requests per class work today; each costs 1 of 20.
- Names are hidden **on the server**, so they do leave the phone. The order says "hidden before any text leaves the phone". The hiding code (RV/names.ts, SH/check.ts) is already shared with the page: run it on the phone first.

I ran the real `question` and `checkAnswer` on invented text:

| Part | Without a server change |
|---|---|
| (a) class summary | Possible through `coach` plus a custom instruction; done/worked/hard not separated |
| (b) each child, with quote | Works through `children`; `from`/`to` map to a second on the phone |
| (c) important moments | **Not possible.** "Kabir fell and hurt his knee" and "Kabir was crying today" were withheld as SAFETY and never sent |
| (d) next class | Works through `next` |
| (e) parent draft per child | **Not possible.** `parent` with a child is dropped (PARENTS) |
| (f) nothing heard about | Work it out on the phone, no AI |

- Any other output form: `checkAnswer` returns null, so BAD_ANSWER.
- A time like `[00:12:04]` in `words` reaches the AI and lands in the quote. Keep times on the phone by letter position instead.
- The regex checks and `sourceOf` do not promise 0 wrong-child lines; the 10 transcripts must measure that.

**Smallest additive change: one door `class-summary`**
- Add it to `DO`, `serverMs`, `Requests`/`Answers`; one entry in `doors`; new files `class-prompt.ts` and `class-check.ts` with their own instruction, schema (a, b, d, e) and checker.
- Reuse `readyFor`, `mayUsePrompt`, `counted`, `ALL[].think`, `sent`. Existing doors and SQL stay untouched.
- Take (c) from fixed rules on the phone (`safetyOf`, RV/safe.ts), shown with the exact words. The live policy of not sending harm to an AI then stays intact.
- An old server answers the new door with INVALID, so the app fails closed.
- Alternative without a deploy: use `feedback` for (a), (b), (d); make (c), (e), (f) with rules. (e) would then be the child's checked lines as a draft.

## CORS / origin
- `Access-Control-Allow-Origin: *`, no Origin check (handler.ts:33). Nothing in the code refuses a native app.

## Logging
- I found no console call in the VL files. The database gets only user id, service and count, plus saved prompts and choices. For `transcribe`, neither sound nor the raw answer is returned (handler.ts:45, 64).
- What Supabase's own gateway logs hold: UNVERIFIED.

## Models and settings (RV/services.ts:18, 63-73, 83-86)

| Use | Model |
|---|---|
| Cloudflare speech | `@cf/openai/whisper-large-v3-turbo`, `vad_filter`, no previous text |
| Cloudflare text | `@cf/google/gemma-4-26b-a4b-it`, thinking off |
| Groq speech | `whisper-large-v3`, `whisper-large-v3-turbo`, word times |
| Groq text | `openai/gpt-oss-120b`, `gpt-oss-20b`, `reasoning_effort: low` |
| Sarvam | `saaras:v4`, `mode=codemix` |

- Text calls: temperature 0, strict JSON schema, one try.
- A service opens only with its key **and** `<SERVICE>_ZDR_CONFIRMED=yes` (VL/counted.ts:12, services.ts:24-28). Which keys are set now: UNVERIFIED; `options` shows it after sign-in.

**Provider limits**
- https://console.groq.com/docs/rate-limits: 10 requests a minute, 100 a day, 8K tokens a minute, 200K a day per GPT-OSS model; Whisper 100 a day, 7,200 sound seconds a day. The page as fetched labels this table **Developer plan**; Free plan values: UNVERIFIED. Repo notes give the same 100 a day and 8,000 tokens a minute, shared with the live app (`10-V6.6-CHANGES.md:346, 394`).
- Cloudflare, per repo: 10,000 neurons a day; 46.63 a sound minute; about 40 a feedback, an estimate (`voice-lab/CONTRACT.md:148`).
- Measured: the largest English request is 8,734 bytes of system + user text, plus up to 3,600 output tokens. Space Groq requests at least a minute apart; how Groq counts reserved output is UNVERIFIED. Hindi needs more tokens; measure it.

## URL, key and environment in the native build
- `config/public-client.json` (public URL and `sb_publishable_` key) is bundled as default through `src/config.ts:1, 34-38`. No secret is needed.
- `scripts/build-android-preview.py:21-23` sets `PARENTPLUS_BUILD_VARIANT=preview`, `EXPO_PUBLIC_APP_ENV=test`, `EXPO_NO_DOTENV=1`. The preview therefore talks to the same hosted project as the web app.
- `app.config.js` changes name and package (`com.parentplus.coach.preview`) only when the variant is `preview`. The scheme stays `parentplus-coach`, shared with the normal app; password sign-in does not use it.
- Microphone blocks to lift for the preview only: `app.json:23-25`, and `build-android-preview.py:59-60, 70`, which **fails the build** if RECORD_AUDIO is present. Replace that check for the listener variant, do not delete it.
- `android-preview.yml` is manual, runs `npm run check`, 45-minute limit, artifact kept 14 days. It is under `.github/workflows/**` (A6).

## Sign-in to reuse
- **Best:** `src/auth/client.ts:49`. On native it keeps the session in SecureStore in chunks (39-43, `storage.ts:117`), renews by itself and overrides sign-out. Use `signInWithPassword` as in `AuthGate.tsx:163`, then `rpc('library_admin_check')`, then `getSession()` for the token.
- Do not mount `AuthGate`/`AuthProvider`; they bring coach and academy flow.
- `admin/voice-lab/session.ts` and `ask.ts` have no DOM use and take `fetch`, URL and key, but `session.ts` needs **synchronous** storage. Feed `createAsk` a small `Session` adapter over the Supabase client.
- `use.ts` is only local choice storage (synchronous). `AbortSignal.timeout`/`any` exist in the installed React Native.

**Traps**
- `supabase.functions.invoke` goes through `boundedFetch`, which stops this path after **15 s** (`requestBudget.ts:18`). Use `createAsk` with plain `fetch`.
- React Native refuses `new Blob([Uint8Array])` (`Libraries/Blob/BlobManager.js:70-72`), and Expo's default `fetch` refuses a `{uri,name,type}` part ("Unsupported FormDataPart", `expo/src/winter/fetch/convertFormData.ts:68-79`). It accepts an object with `bytes()`, such as an expo-file-system `File`; that package is only nested under `expo`, not a direct dependency. Not run on a phone: UNVERIFIED.

## Deployment (DATABASE_CHANGES.md:968-977; SESSION_STATE NOW, Traps)
1. Test, then an independent review on the exact commit, pushed to GitHub (the repository must stay public for the import).
2. Install on `parentplus-dev` only the same single import line with the **new full 40-character commit**, `verify_jwt` true. Never type the bundle.
3. Read back; check 401 without a sign-in and with a false one; record it in DATABASE_CHANGES.md.
4. Way back: the line with 5abcc0d0a.
- For any SQL: additive only, throwaway PostgreSQL first, then `parentplus-dev`, compare md5. None is needed here.
- NOT RUN per the records: a real sign-in, the real services, 3 minutes at Cloudflare.