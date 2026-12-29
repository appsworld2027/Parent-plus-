# Measuring the AI services (10-V6.6-CHANGES 6.5)

Status: the tool is ready and tried with the stand-in. **The measurement is NOT RUN:** it needs voices, and keys in the server's or the runner's secrets.

**What it counts.** Sound to words: wrong words, names lost, names in another spelling ("Arav" for Aarav: the coach is asked), sentences nobody said; for Indian English, Hindi, mixed speech, a noisy room, and a room where nobody speaks. Words to lines: lines the checks had to drop, children found, lines on a wrong child, slow answers. Both for Cloudflare and Groq.

**Who reads.** Adults only, who know that their voice goes once to each service. Never a child, never a real class, never a real child's name: the notes in `notes.json` are invented.

1. Serve this folder and open the page: `npx http-server testing/v6/ai-measure`, then `read.html`. Read each note as after a class, not like a newsreader. For "noisy" let a fan, music or people talk in the background. Three notes have no text: record the room for ten seconds.
2. Each recording is saved on that computer as `en01_name.webm`. Put the files into `voices/` here. That folder never goes into Git. Any sound file works if its name starts with the note's id.
3. The founder enters the keys as secrets, and switches retention off at Groq: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `GROQ_API_KEY`; then `CLOUDFLARE_ZDR_CONFIRMED=yes`, `GROQ_ZDR_CONFIRMED=yes`. Without the last two the tool asks nobody.
4. `node testing/v6/ai-measure/measure.mts` says what is missing. With `--ask` it measures: about four minutes for each 30 recordings. When a service is full, run it again the next day: what is answered is not asked twice.
   When the keys stay beside a relay: `--through ./relay.mjs`, a module whose default export takes `(url, init)` like `fetch` and gives a `Response`. Set the key settings to any word, the two confirmations as they really are; the relay puts the real key and account in. `--most 20` stops after 20 questions to each service, `--service groq` asks one alone.
5. Copy the two tables of `answers/result-<date>.md` into 05-DECISIONS.md. Then each job's switch may be turned on, one at a time. Delete `voices/` and `answers/`.

A word the counting calls wrong only because of its script or spelling: add the pair to `same` in `notes.json` and run again. Nothing is asked again and no code changes.
