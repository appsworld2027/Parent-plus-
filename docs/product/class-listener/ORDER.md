# Class listener: the founder's order, word for word

31 December 2026, given to P499. This file is the requirement; it is not edited. Later decisions stand in `ACCEPTANCE.md`.

> FOUNDER'S ORDER, 31 Dec 2026. You (P499) stay orchestrator, under the same rules; hand over when your token limit says so. This is a new outcome beside the Voice lab: "Class listener", a TEST APP for a real phone.
>
> PURPOSE, my words: "Coach wont provide summary at the end and expects recording during classes are auto summarized and important notes or inputs are taken from there." A class is 1 hour, 3 a day per coach, about 100 coaches. Free to run.
>
> SCOPE
> A separate test build only ("Coach Plus Preview", its own package name). V6.7 stays ON HOLD. No change to coach or parent screens or to the live app. Branch from pilot/development, merge back by PR, main only with my /approve. This order allows the worker sessions you need for it. You open, name, brief, watch and close them yourself; the builder never reviews its own work.
>
> BUILD FIRST: ANDROID
> Reuse .github/workflows/android-preview.yml, which already makes an installable APK, and the Voice lab's code for Shruti, doubtful words, name hiding, feedback and prompt view. Known obstacles: app.json blocks RECORD_AUDIO; src/voice/Recorder.tsx returns nothing in an installed app. Lift the block only in the preview build.
>
> 1. RECORD A FULL HOUR
> - One tap to start, one to stop. Goes on with the screen locked and in other apps, with the system's visible recording notice.
> - Saved in pieces every few seconds, compressed. A call, crash or low battery loses at most a few seconds; it continues or says clearly that it stopped.
> - The app asks for the microphone once.
> - One recording feeds all engines. Never let two engines fight for the microphone.
>
> 2. WORDS, ON THE PHONE, during the class
> - Engines to choose and compare: Shruti; Android's own on-phone recogniser, Hindi and English with language switching (Android 14 and newer), fed from our recording as one long session; IndicConformer Hindi if the phone has the memory.
> - Skip silence. Try to separate the coach from the children: the coach reads three sentences once, and the app marks speech that sounds like the coach. The voice sample stays on the phone and can be deleted. Measure with and without it.
> - Doubtful words marked as in the Voice lab. Show which engine really ran and whether it stayed on the phone.
>
> 3. AUTOMATIC SUMMARY, nothing asked of the coach
> - Input: the words with times, class name, plan of the day, skills, children's names (invented).
> - Output:
>   (a) class summary: what was done, what worked, what was hard;
>   (b) for each child, only what was really said, with the exact words and a tap to hear that moment;
>   (c) important moments: safety, an injury, a child upset, a first success;
>   (d) to do and ideas for the next class;
>   (e) a parent draft for each child with enough evidence;
>   (f) "Nothing heard about": the children not mentioned.
> - "Good, well done!" without a name is never given to a child. No guessing, no scores, no comparison of children. A line without a source is dropped.
> - Two steps: on the phone, pick the passages that matter (names, skills, praise, correction, safety, plan); then AI writes from those only. This also helps to stay inside the free limits.
> - AI to choose and compare: Gemma 4 on Cloudflare; GPT-OSS 120B on Groq; the phone's own AI where it exists (Gemini Nano, Apple's model), only if its Hindi is good enough; fixed rules without AI. Show the exact prompt sent, as in the lab. Names are hidden before any text leaves the phone.
> - Everything is a draft. Nothing is saved to a child or sent to a parent in this test.
>
> 4. FOUNDER COMPARISON
> For founders only (same Admin sign-in as the Voice lab), compare ALL engines on the SAME recording:
> - On the phone: Android's own recogniser, Shruti, IndicConformer. On iPhone later: Apple's own tools.
> - Cloud, through the existing voice-lab function and its daily limits: Whisper on Cloudflare, Whisper on Groq, and Saaras when its key is there.
> - I choose a piece of up to 3 minutes from the hour (30 seconds for Saaras). Only that piece is sent, only after I tap, and the screen says "This piece leaves your phone". This is the ONE exception: everywhere else in this app, sound never leaves the phone.
> - Side by side: play the piece, each transcript following the sound, differences marked, doubtful words, seconds taken, free or paid, stays or leaves the phone. I may type what was really said; then show wrong words % and names right for each. I pick a winner.
> - Keep all results in one table on the phone; export without sound.
> - An engine that cannot run on this phone is greyed out with the reason. One failing engine never stops the others.
>
> 5. TEST REPORT ON THE PHONE after each class
> Minutes recorded and missing; battery used; heat warnings; memory; time until the summary was ready; engine used; words marked doubtful; AI requests and size; my rating of each line: right, wrong, wrong child, missing. Export without sound.
>
> 6. SCREENS, few and plain
> Start class (class, names, engine, AI) - Listening (time, level, last words) - Summary (a to f) - Transcript with sound - Compare - Report. Delete one, Delete all.
>
> IPHONE
> Share everything between both phones except the native part. Build Apple's own tools too (SpeechTranscriber, and the older DictationTranscriber); read the supported languages from the phone itself and show whether Hindi is there. Compile it on a free Mac runner if the repository allows it. Installing on my iPhone probably needs the 99 USD Apple account: do not pay; tell me when the Android numbers are here.
>
> SIZE AND COST
> Work out, from measured text sizes, how many 1-hour classes a day fit in the free AI limits, and what 300 classes a day would cost. Show the sums.
>
> RULES
> Adults and invented names only: a coach talking for an hour with children's noise from a speaker. No recording of a real class with children until I say the parent consent is ready. No sound, transcript or name in the database, storage or logs. No paid service. No existing test is skipped, deleted or weakened.
>
> ORDER
> A. First build: record one hour with the screen locked + Shruti + Android's recogniser + transcript with sound. Give me the APK.
> B. Summary (a) to (f), with prompt view and ratings.
> C. Founder comparison with the cloud engines; then coach's voice, the phone's own AI and IndicConformer.
> D. iPhone compile.
> Two failed tries at an option: leave it out, say why, go on.
>
> DONE WHEN
> - Tests were written first; an independent reviewer says MERGE on the exact commit; full run green; merged into pilot/development.
> - On an emulator: one hour from a sound file, screen locked, app killed and reopened, an incoming call, no network, microphone refused.
> - At least 10 invented class transcripts (English, Hindi, Hinglish) with the right answers written beforehand: 0 lines on a wrong child, 0 invented lines, and the share of important moments found is reported.
> - A test proves that no sound leaves the phone except the piece I tap to compare.
> - Report to me in plain English: the APK link, how to install it, a 10-minute test and a 1-hour test for my phone, robot-tested and phone-tested apart, and what is NOT RUN.
> Ask me only for a payment, a login or a product decision.
>
> MY TEST PHONES:
> Phone Models - 3 Phones
> a. Samsung M36. One UI Version 9.0 Android Version 17
> b. Apple Iphone 15. IOS 27.2.1
> 3rd one is One Plus. Please continue with these details for now
