# Measuring the AI services (10-V6.6-CHANGES 6.5)

Status: the tool is ready and tried with the stand-in. **With people's voices it is NOT RUN.** With computer voices: see "The whole way" below.

**What it counts.** Sound to words: wrong words, names lost, names in another spelling ("Arav" for Aarav: the coach is asked), sentences nobody said; for Indian English, Hindi, mixed speech, a noisy room, and a room where nobody speaks. Words to lines: lines the checks had to drop, children found, lines on a wrong child, slow answers. Both for Cloudflare and Groq.

**Who reads.** Adults only, who know that their voice goes once to each service. Never a child, never a real class, never a real child's name: the notes in `notes.json` are invented.

1. Serve this folder and open the page: `npx http-server testing/v6/ai-measure`, then `read.html`. Read each note as after a class, not like a newsreader. For "noisy" let a fan, music or people talk in the background. Three notes have no text: record the room for ten seconds.
2. Each recording is saved on that computer as `en01_name.webm`. Put the files into `voices/` here. That folder never goes into Git. Any sound file works if its name starts with the note's id.
3. The founder enters the keys as secrets, and switches retention off at Groq: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `GROQ_API_KEY`; then `CLOUDFLARE_ZDR_CONFIRMED=yes`, `GROQ_ZDR_CONFIRMED=yes`. Without the last two the tool asks nobody.
4. `node testing/v6/ai-measure/measure.mts` says what is missing. With `--ask` it measures: about four minutes for each 30 recordings. When a service is full, run it again the next day: what is answered is not asked twice.
   When the keys stay beside a relay: `--through ./relay.mjs`, a module whose default export takes `(url, init)` like `fetch` and gives a `Response`. Set the key settings to any word, the two confirmations as they really are; the relay puts the real key and account in. `--most 20` stops after 20 questions to each service, `--service groq` asks one alone.
5. Copy the two tables of `answers/result-<date>.md` into 05-DECISIONS.md. Then each job's switch may be turned on, one at a time. Delete `voices/` and `answers/`.

A word the counting calls wrong only because of its script or spelling: add the pair to `same` in `notes.json` and run again. Nothing is asked again and no code changes.

## The whole way, with computer voices (`path.measure.ts`)

Sound -> review-words -> review-sort or the phone's fixed rules -> lines on a child, with the app's own code. It counts wrong words, right child, wrong child and time; whether a line is true a reader sees in the list under the table.

1. Voices: `python3 -m venv v && v/bin/pip install piper-tts numpy`; put these from huggingface.co/rhasspy/piper-voices (each `.onnx` and `.onnx.json`) in a folder: `en_GB-alan-medium`, `en_GB-aru-medium`, `hi_IN-pratham-medium`, `hi_IN-priyamvada-medium`, `gu_IN-google-medium`. Then `v/bin/python testing/v6/ai-measure/voices.py <folder>`.
2. Local handlers: `NODE_USE_ENV_PROXY=1 PATH_WAY=local REVIEW_WORDS_AI=on REVIEW_WORDS_SERVICES=groq GROQ_ZDR_CONFIRMED=yes GROQ_API_KEY=placeholder PATH_EVERY=6.5 npx vitest run --config testing/v6/ai-measure/vitest.path.mts path` (where a proxy puts the key in).
3. The deployed function, only after the orchestrator says the switch is on: `PATH_WAY=live PATH_URL=... PATH_KEY=<public key> PATH_TOKEN=<an invented coach's sign-in> PATH_ACADEMY=<that coach's academy> PATH_MOST=50`. Each question counts in that coach's and the live app's free day.
4. `PATH_SORT=yes` asks review-sort as well; the words heard before are used again and cost nothing.

The notes are in `notes.json` and `notes-path.json` (Gujarati, whole class). The free account allows about 100 questions a day for each listener, shared with the live app: read `x-ratelimit-remaining-requests` first.

A computer voice reads English words in a Hindi sentence with a Hindi mouth: the mixed notes are harder here than from a person.

`cost.measure.ts` asks nobody: it counts what the comparison costs a coach on 22 recorded answers (`real-answers.json`). Run it with `... vitest.path.mts cost`.
