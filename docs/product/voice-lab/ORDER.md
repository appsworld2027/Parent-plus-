# Voice lab: the founder's order, 30 Dec 2026

Status: APPROVED (typed or pasted by the founder in P457's chat). How sessions work is left out here: it stands in AGENTS.md, RULES-DETAIL.md (A14, C5, C7, C11, C12) and the live record. From "What I must be able to test" on, the words are the founder's own.

**The founder's own summary:** "Remember in Admin I as founder should be able to test a. Recording expertise b. Live transcript generation capabilities c. Review capabilities d. Words that are less confident or doubtful during captured confidence e. AI processing and generating proper feedback capabilities with different AI tools and prompt that was sent to AI tools visibility".
**Order:** "Build all option to capture voice and transcript as API for me in Admin portal to test and use based on my inputs", with multiple options for recorder, transcript generator and AI feedback provider. V6.7 stays ON HOLD; change no coach or parent screen.
**Delivery order:** first a preview with recorder + Shruti + Cloudflare + Groq + feedback, and tell the founder. Then the rest.
**Read and reuse first:** public/admin/* (sign-in in courses.js), the Admin headers in vercel.json, tests/vercel-headers.test.ts, src/voice/Recorder.tsx, supabase/functions/_shared/review/*, supabase/functions/review-words/ears.ts, testing/v6/ai-measure/*. No second copy of the service calls, name hiding or comparison.

## 3. What I must be able to test
Page: /admin/voice.html, linked from the other Admin pages, same sign-in and look, made for a phone first. At the top, my inputs: subject, class, age group, invented children's names, skills, language (Auto, English, Hindi, Hinglish). Remembered on this device. Then five tabs:

**a. RECORDING**
- Choose: standard; voice focus (voiceIsolation, noise suppression, automatic level where supported); raw.
- Record, Pause, Stop, play back; live level; "Come closer" when too quiet or too noisy. Also "Use a sound file".
- Saved to the phone every few seconds. A call, reload or crash loses at most a few seconds, and the recording is offered again.
- Quality report after each recording: length, seconds missing, too quiet, too loud, background noise, which processing the phone really switched on.
- "Compare recorders": I say the same sentence with each and hear them side by side.

**b. LIVE TRANSCRIPT**
- Words appear while I talk, for engines that can do it. Show seconds to the first word and how far the words lag behind.
- The final transcript after Stop stands beside the live one, with the differences marked.
- "Run all": the SAME recording through every chosen engine, side by side. One failing engine never stops the others.
- I may type what was really said; then show wrong words %, names right, invented words and time.

**c. REVIEW**
- Play the recording with the transcript following it; tap a word to hear that moment; slower and faster.
- Correct words; undo; assign a line to a child. My corrections are counted: how many words I had to change.
- Switch Hindi letters / English letters. It changes the letters, it does not translate.

**d. DOUBTFUL WORDS**
- Each word is sure, doubtful or "too noisy". Doubtful words are underlined and listed, with the reason: low score from the engine; two engines heard it differently (show both); a name close to one on my list; loud noise at that second.
- Tap to hear it, then accept, choose the other wording or type.
- A slider for how strict the marking is.
- Our own measurements showed that Whisper's own score is not trustworthy (testing/v6/ai-measure/SUMMARY.md). Never use it alone; say so on the page.
- When I corrected a transcript, show: wrong words that were marked, wrong words NOT marked, right words marked for nothing.

**e. AI FEEDBACK AND THE PROMPT**
- Choose one or more providers; run them on the same transcript, side by side.
- Result: coach version, parent version, one line per child with the exact words it came from, next step, "not sure about". A line without a source in the transcript is not shown as fact; list it as dropped, with the reason.
- "See what was sent": the exact and complete request for each run: instruction, my inputs, transcript with names hidden, answer form, model, settings. Also the raw answer, what our checks removed, time and size. The key is never shown.
- Edit the prompt and run again. Keep versions with a name, compare two versions, go back to the original. Editing here never changes the live app's prompt.
- I rate each result Good, OK or Bad, with a note.

Then: RESULTS, a table of all runs with my ratings, export as CSV without sound; and "Save as my choice" for recorder + transcript + AI + prompt version. It changes nothing for coaches; the later V6.7 build reads it.

## 4. Options to build
Every option shows: Ready / Needs download / Needs key / Not on this phone; "sound stays on this phone" or "sound leaves this phone"; cost and free limit. Never offer what does not work; say why.
- On the phone: Shruti by Udgam Labs (about 30 MB, Apache-2.0, huggingface.co/udgamlabs/shruti, live example udgamlabs.com/models/shruti), given the children's names as keywords. IndicConformer Hindi int8 (about 131 MB, huggingface.co/nmukthap/vertexvoice-indic), only if it really runs in a phone browser. The browser's own speech service, labelled "sound may leave this phone".
- Cloud: Whisper on Cloudflare; Whisper on Groq; both with the existing comparison. Sarvam Saaras, codemix mode: build it, test with recorded answers, show "Needs key"; create no account and pay nothing.
- AI feedback: the Cloudflare and Groq text models in services.ts; one more free Groq text model if limits allow; fixed rules on the device without AI.
- Not allowed: Gemini's free plan, NVIDIA's trial, any paid service.
Check each licence, address, size and limit on the maker's own page.

## 5. One API
- One small interface per kind (recorder, transcriber, feedback): id, name, status, limits, privacy label, run(). A new provider = one new file and one line in a list.
- One new edge function, voice-lab: options, transcribe, feedback. The server checks sign-in and Admin with the same rule as the other Admin pages, refuses everybody else, and holds all keys.
- One answer shape for all: text, pieces with seconds, words with certainty and reason, time taken, or a plain error (full, too slow, no key, no speech).
- Free limits are shared with the live app: at most 20 cloud requests per service per day from the lab, counted on the server; show what is left. Use the existing secrets; zero retention must be confirmed as services.ts requires.

## 6. Rules
- Adults' voices and invented names only; say so on the page.
- Cloud speech is for this lab only. For coaches the decision of 30 Dec stands: words are made on the phone only.
- No sound, transcript, name or sent prompt in the database, storage or logs. They stay on my device, with Delete one and Delete all. The server keeps only my saved choice, my prompt versions (instruction text only, refused if it holds a name from my list) and the daily count.
- Children's names are hidden before any text goes to an AI, with the existing code.
- The Admin security header blocks WebAssembly, sound playback and outside addresses. Open only what is needed, only for /admin/voice.html. Models: fixed version, hash checked. If your cloud cannot download one, let my browser fetch it from the maker's address.
- Database: additions only; throwaway database first, then parentplus-dev.

## 7. Done when
1. Each of a to e has its own acceptance list and tests, written before the code.
2. Real Chromium tests with a fake microphone and invented sound: record, pause, stop, play; reload in the middle; microphone refused; offline; provider full; provider slow; no speech; 3 minutes.
3. Tests prove: a coach, a parent and a signed-out visitor are refused; no key reaches the browser; on-phone engines send no sound; the prompt shown is exactly the prompt sent.
4. Widths 320, 360, 390, 430 and a computer: nothing cut off; keyboard and screen reader work.
5. Existing Admin, voice and header tests pass; no test weakened.
6. The independent reviewer says MERGE on the exact commit; full run green; merged into the parent.
7. The function is live on parentplus-dev and a Vercel preview is open for me.

## 8. Report to me, plain English, short
At the first preview and at the end: the link; a to e each with PASS, FAIL or NOT RUN; robot-tested, phone-tested and coach-tested apart; each option Ready or why not; free requests left today; a 10-minute phone test script covering a to e. Then update SESSION_STATE.md and close all sessions, yours last.
