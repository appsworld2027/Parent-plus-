# Review of the Voice lab contract (P457, 30 Dec 2026)

Independent reviewers, four lenses; a second one tried to refute each finding. Only the confirmed ones stand here. The contract reviewed: 582fe0a09. The cure under "Do" is the checked one and wins.

## privacy

### privacy-1 BLOCKING: A listed name still leaves in an edited prompt, and in the inputs, when it is in Urdu letters, in an address, or nearly spelled
Owners: C2, C1, P457. Where: CONTRACT.md section 5 'An edited prompt' and 'Request to an AI'; C2 seam mayUsePrompt; VL-E-07, VL-E-10

Why: Confirmed by probe on names.ts and harmless(). List ['Mira']: 'Always praise میرا first' comes back unchanged with no labels while unreadable() is true. 'mira@example.com' and 'www.mira.com' become 'an address' with no labels, and harmless() leaves them as they are. 'MiraShah' gets a label with listed=false. So the exact rule in section 5 lets these out in the instruction, and 'each passed through one disguise(names)' lets Urdu letters out in the inputs, against VL-E-07 'both scripts'. For list ['Mira Shah'] and prompt 'Mira', who.said is 'Mira Shah', which does not stand in the prompt. The proposed cure part (1), refusing every unlisted label, is wrong: 'Indian' in 'Write for Indian parents', and 'Return' and 'Mirror' (list ['Rehan']), also get listed=false labels. Ordinary prompts would then be refused with 'holds a name from your list'. A misspelling such as Mirq cannot be told apart from these, so it should stay allowed and be stated as a known gap.

Do: Section 5, 'An edited prompt': mayUsePrompt refuses (a) labels with who.listed true whose word is not in ORIGINAL, as now; (b) any text where unreadable() is true; (c) any link or e-mail address; (d) a listed name joined to more letters that begin with a capital (MiraShah). It does NOT refuse other labels with listed=false ('Indian', 'Return' get them too); a misspelt name is a known gap and the page says so. The words returned, and compared with ORIGINAL, are the words as they stand in the prompt (found with hide().back), not who.said. The same check covers the version's name. 'Request to an AI': every input field goes through `unreadable(t) ? '' : names.hide(harmless(t)).text`, as in sort.ts. Tests in VL-E-07 and VL-E-10: Urdu letters, an address, MiraShah, 'Mira' with 'Mira Shah' on the list, and 'Write for Indian parents' is allowed. Owners: C2 (writes it), C1 (calls it at both doors), P457 (text).

### privacy-2 not blocking: 'sent' as described would send the whole recording and the raw transcript back for a speech call
Owners: C1, P457. Where: CONTRACT.md section 5 'The prompt shown is the prompt sent' and section 2 Seams ('the counted fetch, which also fills sent'); contract.ts Failure.sent

Why: The text is ambiguous. Section 2 says the counted fetch 'also fills sent' without limiting it to feedback, and Failure.sent is shared by all doors. In services.ts, hear() sends base64 JSON to Cloudflare and FormData to Groq, and FormData cannot be Sent.body: string. A literal builder would return about 7.7 MB with a failed transcribe. It is not blocking: Answers.transcribe has no 'sent', the 'prompt shown is the prompt sent' rule and VL-E-06 are about feedback, and only C1 owns the code, so nothing between lanes breaks.

Do: Add one sentence to section 5 and to the comment on Failure.sent: 'sent is filled only for the feedback door; for transcribe the counted fetch only counts and keeps neither body nor answer.' Test: a failed transcribe has no 'sent'. Owners: C1 (P457 for the type comment).

### privacy-3 not blocking: The raw answer can carry the account's identity, and VL-H-05 as written contradicts 'show what was sent'
Owners: C1, C2, P457. Where: CONTRACT.md section 4 ('except in sent[].raw'), section 5; contract.ts Sent.raw, Sent.url; ACCEPTANCE VL-H-05

Why: VL-H-05 ('no service address reaches the browser', 'every answer searched') cannot hold literally together with Sent.url, which must equal the caught address. The contract redacts the account number only in url, while raw is passed on 'unread by our checks'. Today body() in services.ts cancels error answers unread, so passing them on is new. That Groq's rate-limit text names org_... is known but was not probed. It is not blocking: contract.ts wins over the text for url, the reader is only an admin, and the order's hard rule covers only the key. The ACCEPTANCE row still needs correcting, or a tester will report a false failure or a builder will hide url.

Do: Section 5: 'Before raw is put in Sent, every value of the key and account settings, and every org_[A-Za-z0-9]+, is replaced by "…", as in url; body is never altered.' VL-H-05: 'No key, account or organisation number in the built files or in any answer; service addresses are not in the built files and in answers stand only in sent[].url.' Test: an error answer that repeats the key, the account number and an org id. Owners: C1 (counted.ts does the replacing), C2 (its tests), P457 (text).

### privacy-4 BLOCKING: A refused count reaches the founder as 'The service failed', because services.ts swallows it
Owners: C1, C2. Where: CONTRACT.md section 5 first bullet and the runFeedback seam in section 2; VL-G-01, VL-G-05, VL-E-14

Why: Confirmed by code and probe. inOrder catches everything ask throws and ends with new ServiceFault('fault'). think() with a fetch that throws an own error ended as ServiceFault 'fault' with no cause. LIMIT, UNAVAILABLE and NOT_ADMIN from the count therefore become PROVIDER, which is in FAILED ('a request has been used') although nothing left. Section 5 demands LIMIT, but the runFeedback seam gives C2 only a throwing fetch and returns a finished Result, so nobody is told who restores the code. hearHindi needs its `again` stated too, or a builder may count twice. SLOW is lost the same way, because an aborted signal also ends as 'fault'.

Do: Section 5, first bullet: 'services.ts turns every error of its fetch into fault or full. So counted.ts keeps the first refusal of the count (LIMIT, UNAVAILABLE, NOT_ADMIN) beside the fetch. When hear, hearHindi or runFeedback then throws or returns a failure and a refusal is kept, C1's handler answers with that code and no other. A good answer stays good (hearHindi keeps its first answer when the second question is refused). For hearHindi, `again` is () => Promise.resolve(true), because the fetch counts. Whoever calls think or hear reads SLOW from signal.aborted, not from the error.' C2 returns its own failure and does not guess LIMIT. Tests: the 21st call and a count that cannot be made, both through the real think() and hear(). Owners: C1, C2.

### privacy-5 BLOCKING: The worker header does not contain the third-party engine: the worker may send to our server, Supabase and any *.hf.co address
Owners: B1, B2, P457. Where: CONTRACT.md section 7 (both sources 'with exactly' the same policy); section 2 hear/worker.ts and model.ts; VL-B-12, VL-H-09

Why: The contract gives worker.js the page's connect-src ('self', Supabase, huggingface.co, *.hf.co) 'with exactly' that text, while the order says 'open only what is needed'. I fetched needle.js and needle.wasm; sizes and SHA-256 match the contract. The code contains fetch and XMLHttpRequest and takes Module.wasmBinary. Probe in real Chromium: a worker served with connect-src 'none' and script-src 'self' 'wasm-unsafe-eval' loaded needle.js by importScripts and started from wasmBinary passed by the page, with the _needle_* functions present. Its fetches to our own address and to huggingface.co were refused. So the tighter header works and makes 'sound stays on this phone' enforced for that code. The hash-pinned engine lowers the risk, but B1 freezes the header text in a test and B2 must decide now where the download runs.

Do: Section 7: /admin/voice.html keeps the header as written. /admin/voice/worker.js gets its own: `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. Section 2: model.ts runs on the page; it downloads and hashes the model and needle.wasm and transfers the bytes to the worker (createNeedle({ wasmBinary })). The worker loads needle.js with importScripts and never uses the network; the same holds for onnxruntime-web if IndicConformer is tried. The header test holds two exact texts, both rules after /admin(.*). VL-B-12 also shows in real Chromium that a fetch from the worker is refused. VL-H-09: the model address is open for the page only. Owners: B1 (vercel.json, header test, the header in the stand-in server), B2 (model.ts, worker.ts), P457 (text).

Refuted: none

## seams

### seams-1 BLOCKING: Nobody owns recording from tab b: no shared recording service, and Store cannot write sound
Owners: B1, B2, P457. Where: admin/voice-lab/tab.ts (Lab, Store); contract.ts RecordInput, LiveHearing; CONTRACT section 2 'Seams'

Why: Confirmed in tab.ts: Store has put (rows only), get, all, sound, remove and clear. Nothing takes a Pcm piece, so B2 cannot save a recording made in tab b through any shared interface. LiveHearing.feed has no named caller. RecordInput.piece is documented as every LAB.pieceSeconds = 2 s, too coarse for live words and for VL-B-03. No other section covers this.

Do: One callback is enough. contract.ts, RecordInput comment: 'piece is called about every 250 ms and once at the end'; LAB.pieceSeconds stays the size of a stored row. tab.ts, Store: add `piece(recording: string, p: Pcm): Promise<void>`. tab.ts, Lab: add `record(recorder: string | null, on: { piece?(p: Pcm): void; level(loud: number): void; ended(why: LabError | null): void }): Promise<Result<{ id: string; recording: Recording }>>` (null = the chosen recorder, else standard). Seams: 'B1 writes lab.record. It collects pieces into 2 s rows, writes the row, stops at 180 s, on a call or when the phone is full, and makes the quality report. recording.stop() resolves when all is stored. One recording at a time. Tabs a and b both use it and nobody else opens the microphone. B2 starts live() first, passes piece to hearing.feed, on stop calls finish(), then run() on lab.store.sound(id). The browser speech service opens its own microphone and ignores feed.' Owners: B1, B2, P457.

### seams-2 BLOCKING: No current recording, no way to choose the transcript, and the chosen options cannot be read
Owners: B1, B2, B3, C2, P457. Where: admin/voice-lab/tab.ts, Lab: transcript(), choose()

Why: Confirmed: Lab.transcript() returns 'the transcript chosen on the page', but no member sets it. choose() takes engine ids only and Choice cannot be read back; ask('choice') gives only the last choice saved on the server. There is no current recording at all. Four owners would each invent private state, so tabs b, c, d and e could show different recordings.

Do: tab.ts, Lab: add `recording(): KeptRecording | null; use(what: { recording: string } | { transcript: string }): void; choice(): Partial<Choice>`. Comment: 'use({transcript}) also makes its recording current. use({recording}) takes its newest final transcript, or null. A new recording becomes current by itself. B1 keeps recording, transcript and choice on the device and calls changed(). When the current row is deleted, both become null.' Tab a and results call use for a recording; tabs b and c and results call use for a transcript. Owners: B1, B2, B3, C2, P457.

### seams-3 BLOCKING: KeptTranscript cannot hold what tabs c and d must keep: child per line, accepted words, places after a correction, live or final
Owners: B2, B3, B1, C2, P457. Where: admin/voice-lab/tab.ts, KeptTranscript; ACCEPTANCE VL-C-01, C-06, C-08, D-07, D-09, B-04

Why: Confirmed: KeptTranscript has no field for the child of a line (VL-C-06 needs it kept), for an accepted doubtful word (VL-D-07), or for the link from a corrected word to its time after a reload (VL-C-01, C-08). B3 may not change tab.ts. The live/final point is weaker, since firstMs is non-null only for a live run, but a failed live run cannot be told apart, so an explicit field is right.

Do: tab.ts, KeptTranscript: add `live: boolean; edited: { text: string; word: number | null; accepted?: boolean }[] | null; lines: { from: number; to: number; child: string | null }[]`. Comments: 'word = place in result.words, null = added by the founder; one word corrected into two gives two entries with the same place; a deleted word is absent. lines: from inclusive and to exclusive, places in edited or else in result.words; whoever changes edited moves them. marked: one for each of result.words, same order, or empty. corrected = the joined text of edited.' B2 writes live, edited null, corrected null, changed 0, lines [] and marked []; afterwards only B3 changes these. Owners: B2, B3, C2, B1, P457.

### seams-4 BLOCKING: A refused count, a timeout and an unusable answer all arrive as the same 'fault', so LIMIT, UNAVAILABLE, SLOW and BAD_ANSWER are lost between C1 and C2
Owners: C1, C2. Where: CONTRACT section 2 'Seams' (runFeedback) and section 5 (counted.ts); services.ts inOrder

Why: Confirmed by probe against the real think(): a fetch throwing LIMIT, one that never answers and a 200 with 'not json' all give ServiceFault 'fault'; only 429/503 gives 'full'. runFeedback gets just ask and sent, and an empty sent cannot separate LIMIT from UNAVAILABLE. C1 holds the reason and C2 returns the code, with no seam between them. The probe also showed that init.signal.aborted is true only in the timeout case, so the helper can detect SLOW without another clock.

Do: counted.ts (C1) returns `{ ask, sent, code(e: unknown): LabError }`, and runFeedback's d gains `code(e: unknown): LabError`. Order of the rule, for the last call: count refused = LIMIT; count not possible = UNAVAILABLE; its init.signal or the outer signal aborted = SLOW; ServiceFault 'full' = FULL; status 200 = BAD_ANSWER; else PROVIDER. runFeedback answers d.code(e) with `sent` in every Failure after a call; C1 adds `left`. C1 uses the same helper for transcribe. Also say: hearHindi's `again` is `async () => true` here, because the counted fetch already counts the second question. Owners: C1, C2.

### seams-5 BLOCKING: A tab is never told that it was left
Owners: B1, B2, B3, C2, P457. Where: admin/voice-lab/tab.ts, Tab = { mount, show? }

Why: Confirmed: Tab has only mount and show?, and Lab.changed fires for inputs, transcript, limits or store. B2 and B3 are never told that another tab was opened, so live hearing in tab b and playback in tabs c and d would go on behind another tab. The proposed cure should not cancel the recording, because cancel could lose what was said, and it should not end 'Run all' on a mere tab change.

Do: tab.ts, Tab: add `/** Another tab is shown, sign-out or pagehide: stop live hearing and playback. Runs go on. */ hide?(): void`. main.ts (B1) calls it, and itself ends an open lab.record with stop(), not cancel(), so the recording is kept. At sign-out main.ts reloads the page after that, which ends all runs. Owners: B1, B2, B3, C2, P457.

### seams-6 not blocking: Nobody is named to run the second listener and to store the marks
Owners: B2, B3. Where: CONTRACT section 9 mark(main, others, ...); contract.ts Choice.second; KeptTranscript.marked

Why: Sections 5 and 10.2 say one transcribe per engine for the comparison, but not who starts the second listener, who picks Choice.second, or which rows are `others`. Section 9 says only what mark() does. B2 and B3 can each assume the other does it. The harm is limited: after 'Run all' there are several rows and tab d can work, and a double run costs one request. So it is a clarification, not a stop.

Do: Add to Seams: 'Tab b has the choice of the second listener (lab.choose({second})) and runs it with the first, never the same engine twice, one row per engine. Tab d starts no engine. Its others are the newest row of each other engine for the same recording with result.ok and live false, the chosen second first; Marked.other is the wording of the first one that differs. It stores marked on the current transcript row. Without others: the ONE_LISTENER banner and a button to tab b.' Owners: B2, B3.

### seams-7 not blocking: Rows have a lane, not an owner; four lanes cannot run their tests until B1's shell exists, and their own check is red by design
Owners: B1, B2, B3, C1, C2, P457. Where: ACCEPTANCE.md column Lane; CONTRACT section 2 ('the owner of a row is the owner of its file here', 'Built files'); section 3 page-built.test.ts

Why: Partly real. Rows over several files (B-10, F-03, H-11, I-01 to I-04, E-12, E-16) have no single owner under 'the owner of a row is the owner of its file'. B2, B3 and C2 also cannot run an E2E row before B1's build script, config and stand-in server exist, and C2 needs C1's services argument; no order of delivery is written. Refuted: the check is not red by design. page-built.test.ts compares files in the working tree, so a lane that builds before the check is green locally and only leaves the files out of the commit.

Do: Add to section 2: 'Rows over several files: each tab's owner proves H-11 and I-01 to I-04 for its own tab in its own spec, with B1's shared helper; B1 proves them for the page and results. B-10 and B-12 = B2. B-09, G except G-03, H-01, H-02, H-05 to H-07, and the server half of E-12, E-16 and F-03 = C1. E and I-05 = C2. C and D = B3. The rest = B1. Order: B1 pushes first the shell (build script, main, store, ask, record, config, stand-in server, helper); C1 pushes first counted.ts and the services.ts argument; the others start with unit tests and merge these before E2E. Run the build script before npm run check, then leave the built files out of the commit; a lane's own CI may be red only in page-built.test.ts, and the joiner rebuilds and must be green.' Owners: B1, B2, B3, C1, C2, P457.

Refuted: The cloud listeners cannot return word times through services.ts as the contract allows it to change

## browser

### browser-1 BLOCKING: The Live tab has no way to record: Store cannot take a piece, and nobody owns 'record, save and listen at once'
Owners: P457, B1, B2. Where: admin/voice-lab/tab.ts (Store, Lab); CONTRACT section 2 Seams; contract.ts RecordInput

Why: Confirmed in tab.ts. Store has put/get/all for three tables, plus sound() (read only), remove and clear, and nothing that writes a piece. RecordInput.piece returns void, although its comment says 'the store writes it before it is waited for'. The seams give B2 only `recorders`, a raw microphone source, while KeptTranscript.recording is required and VL-B-04 needs the final transcript of the same recording. B1 owns store.ts and record/*, B2 owns hear/tab.ts, so B2 cannot do this without a private agreement or a second store path. Tab has only mount and show, no 'left' call, so VL-A-14 (microphone given back when the tab is left) also needs one owner of the running recording.

Do: tab.ts, one new member of Lab, built by B1: `record(recorder: string, on: { /** Blocks of about 0.5 s, for live words. */ heard?(p: Pcm): void; level?(loud: number): void; /** Once, only when nobody asked: call, headset, 180 s, NO_ROOM, tab left. Everything heard is already stored. */ ended(why: 'taken' | 'full-length' | 'left' | LabError): void }): Promise<Result<{ id: string; recording: Recording }>>`. In it B1 makes the KeptRecording row (whole false), writes a 2 s piece to IndexedDB at a time, stops at LAB.seconds, and on Stop or ended writes the last piece, the quality and whole = true. The returned recording.stop() resolves only after that, so store.sound(id) is complete. One recording at a time: a second call is refused. main.ts ends it when the tab changes or the person signs out. Tabs a and b both use it; B2 never calls `recorders` or getUserMedia. The Store needs no public write for pieces.

### browser-2 BLOCKING: Shruti's live call returns only the newly settled words and can take longer than the sound it is given, so live words get lost or fall further and further behind
Owners: B2, B1, P457. Where: CONTRACT section 11 Shruti row; contract.ts Transcriber.live ('words gives all words so far'), RecordInput.piece / LAB.pieceSeconds

Why: Run again here in Node with the pinned needle.wasm, shruti.cact (hash matches) and 11 s of speech. `text` and `words` hold only the words this call settled. Call 1: empty, pending 'and so'. Call 2: 'and so'. Calls 3 and 4: empty. stop: only the last words. The maker's needle.h says the same: 'commits the words two consecutive passes agree on'. Each call computes the waiting sound again, so 1 s calls rose from 348 to 1331 ms by second 10 and passed real time on this machine; 2 s calls stayed below it (315 to 1358 ms). Section 11 says only '`words` and `pending`' and contract.ts says 'words gives all words so far', and tests use no real model, so the fault would stay green. A phone was not measured.

Do: Section 11, Shruti row: 'Each _process answer holds ONLY the words settled by that call (`text`, `words`, times from the start of the stream) and `pending`, the unsettled tail, which is replaced every time. shruti.ts appends the settled words to its own list and hands on list + pending to `words(...)`; the page shows the tail as not final. _stop gives the last words: append them too. At most one call runs: sound that arrives meanwhile is collected and handed over as one block of at least 1 s, because a call computes the waiting sound again and gets slower. lagMs is measured and shown.' Unit test in hear-*.test.ts with recorded answers: '', 'and so', '', 'my fellow'. B2 feeds from Lab.record's `heard` (finding 0); the 2 s store pieces stay.

### browser-3 not blocking: The browser's speech service cannot use feed(Pcm), and running it beside our recorder can end the recording as 'a call'
Owners: P457, B2, B1. Where: contract.ts LiveHearing.feed; CONTRACT section 8 (muted for 2 seconds = taken by a call) and section 11 browser row

Why: The contract contradicts itself. The browser row says 'Microphone only' and 'Recording at the same time may fail: say so', yet the only live interface is feed(Pcm) from a running recorder, and section 8 ends a recording whose microphone is muted for 2 s as taken by a call. The speech service opens the microphone itself, so a mute it causes would show as a false call message. KeptTranscript.recording is also required, so a live-only run has nothing to point to. The Option type belongs to P457, so B2 cannot mark such an engine alone. The mute on iPhone and Android is platform knowledge, not run here. Not blocking: one optional field, one engine, no other part changes.

Do: contract.ts, Option: `/** Opens the microphone itself: feed() does nothing, and our recorder must not run beside it. */ ownMicrophone?: true;`. Section 11, browser row, in place of 'Recording at the same time may fail: say so': 'With ownMicrophone the Live tab does not call Lab.record. It shows the live words only, writes no recording and no KeptTranscript, and says before the start: "This service uses the microphone itself. Nothing is recorded, so there is no final transcript, Review or Run all." run() answers NOT_HERE with that reason. Its microphone is also given back when the tab is left (abort()).'

### browser-4 not blocking: Nothing keeps the phone awake: with nobody touching it, the screen locks within the 3 minutes and the recording stops or has a hole
Owners: B1, B2, P457. Where: CONTRACT section 8; ACCEPTANCE VL-A-07, VL-A-09; the founder's phone test 'lock the phone in the middle'

Why: Contract, acceptance list and types hold no wake lock, no visibility change and no AudioContext state. The only interruptions defined are 'track ended' and 'muted for 2 s'. Talking for up to 3 minutes without touching the phone is the core use, and locking the phone is in the founder's script, so an auto-lock would stop samples with no defined result and robot tests would stay green. Loss is already bounded by the 2 s rows, and it all sits in B1's recording code, so it does not block. Lock behaviour of real phones was not run here.

Do: Section 8: 'While a recording runs, hold navigator.wakeLock ("screen") and ask again when the page becomes visible; missing or refused is no error. No samples for 2 s while not paused, or an AudioContext that is not `running`, is an interruption: write the open piece at once, also on visibilitychange to hidden and on pagehide. While the page is hidden, wait. When it is visible again, try resume() once: if samples come within 2 s, go on and count the hole in `missing`; if not, end as in VL-A-07. A track that ended, or is muted for 2 s while the page is visible, ends it as before.' E2E: suspend the context by hand, once with return and once without; wakeLock as a stand-in that refuses. B2 needs the wake lock only for a long phone run and takes it from a small helper in ui.ts.

### browser-5 not blocking: The contract does not say how the microphone becomes 16 kHz, and the obvious ways differ between browsers or spoil the sound
Owners: B1. Where: CONTRACT section 8 'plain samples (16 bit, 16 kHz) from an AudioWorklet'; record/tap.ts

Why: Section 8 asks for 16 kHz samples from an AudioWorklet and says nothing of the conversion, though the maker's capture-worklet.js states that samples arrive at the context's own rate, usually 44.1 or 48 kHz. Dropping samples without a filter would fold noise into speech, stay unseen in every listed test, and falsify the comparison the lab is for. The finding overstates the other route: a 16 kHz AudioContext is converted properly by Chromium, and the claimed trouble in Safari was not shown. It is one owner's file with no effect on others, so not blocking.

Do: Section 8: 'The AudioContext runs at the phone's own rate; tap.ts converts to 16 kHz with a low-pass filter whose state continues across blocks, for any input rate. Never by leaving out samples.' Unit test at 44,100 and 48,000: a 1 kHz tone keeps its level within 1 dB, a 10 kHz tone falls by at least 40 dB, and 180 s give 2,880,000 samples, give or take one block. The sentence about creating the context before getUserMedia may be left to B1.

### browser-6 not blocking: 'Offline: phone engines run' fails when the worker was not started before the network went, even though the model is on the phone
Owners: B2, B1. Where: ACCEPTANCE VL-B-10; CONTRACT sections 7 and 11 (only the model's download is described)

Why: Confirmed by probe: page open, network cut, new Worker(...) fails to load in Chromium. vercel.json sets no lasting cache for /admin/, and the maker's worker keeps only the model, fetching needle.js and needle.wasm at each start. So 'Ready' with the model on the phone can be false, against VL-B-10, and a test with a warm or stand-in engine would not show it. Ending a worker for Stop makes the same hole while offline. It is also unsaid whether Delete all (B1) removes the model (B2). Confined to B2 plus one line for B1, so not blocking.

Do: Section 11: 'model.ts keeps the model in Cache Storage under a name that begins with `voice-lab-`; without room it runs from memory. When the model is there, the worker with needle.js and needle.wasm is started as the page opens; Status is `ready` only after the engine has answered. Stop ends the worker (terminate), so a spare worker that has already loaded both files, but not the model, stands by; the page keeps the WebAssembly bytes. A reload without network is not promised.' Store.clear (B1) also deletes every cache whose name begins with `voice-lab-`, and the question before Delete all says that the model must then be downloaded again. VL-B-10 cuts the network after the page opened and before the first run, and once more after a Stop.

Refuted: The built worker cannot load needle.js unless it is a classic worker with an explicit path and the WebAssembly bytes handed over; A Shruti run is one long call that cannot be stopped by a message and shows no progress

## order

### order-1 BLOCKING: Live words have no path from the microphone: tab b gets no sound, cannot store a recording, and cannot save a live transcript as live
Owners: B1, B2, P457. Where: admin/voice-lab/tab.ts (Store, Lab, KeptTranscript); CONTRACT section 1 row b, section 2 Seams, section 8; VL-A-14, VL-B-02, VL-B-03, VL-B-04

Why: Only partly refutable. The microphone is reachable: section 2 has B1 export `recorders` from record/list.ts, so B2 could run one and pass each `piece` to LiveHearing.feed. But Store has put/get/all/sound/remove/clear and no way to write a piece. B2 therefore cannot keep the live run's sound, so it has no recording for the final transcript, for KeptTranscript.recording or for tabs c and d. KeptTranscript also cannot say which text is the live one: firstMs is null both for a final run and for a live run without words. Pieces come every 2 s (LAB.pieceSeconds) while section 11 says Shruti takes about 1 s at a time, so words lag at least 2 s. VL-A-14 stops recording when tab a is left, so tab b cannot lean on tab a. Nothing says who starts the live recording.

Do: P457: (1) CONTRACT section 2 Seams: 'A live run starts in tab b with its own Record / Pause / Stop, through B1's `startRecording(lab, recorderId, on: { sound(p: Pcm): void; level(loud: number): void; ended(): void }): Promise<Result<{ id: string; recording: Recording }>>` in record/list.ts. Tab a uses the same function. It writes the row and pieces and, after stop, the quality report. Leaving tab b ends it as in VL-A-14.' (2) Store: add `piece(recording: string, p: Pcm): Promise<void>`. (3) RecordInput: add optional `sound?(p: Pcm): void`, samples at least every 0.5 s for live hearing; `piece` stays at 2 s for the store. (4) KeptTranscript: add `live: boolean`. (5) After Stop the same engine hears the stored WAV for the final text. The browser service cannot, so tab b says so and offers another ready engine for the final text. B1 builds startRecording and piece first, and B2 tests against its signature.

### order-2 BLOCKING: Nobody can choose the recording or transcript that tabs c, d and e work on
Owners: B1, B2, B3, C2, P457. Where: admin/voice-lab/tab.ts, Lab.transcript(); CONTRACT section 1 rows b to e; VL-B-05, VL-C-01, VL-D-02, VL-E-01

Why: Confirmed in tab.ts. `transcript()` is 'the transcript chosen on the page', but no member of Lab sets it. `choose(Partial<Choice>)` takes option ids only, and no current recording is exposed. 'Run all' (VL-B-05) leaves several KeptTranscripts, and `result` may be a Failure. main.ts (B1), tab b (B2), tabs c and d (B3) and tab e (C2) all depend on this one value, so separate guesses will not fit together.

Do: P457: add to Lab `use(what: { recording?: string; transcript?: string }): void` and `recording(): KeptRecording | null`. Rules: use() fires `changed`; using another recording clears the transcript unless one is given; `transcript()` returns only a row whose result.ok is true and that belongs to the current recording; with none chosen, it is the first successful final (not live) one of that recording. Tab a calls use() after Stop and on tapping a recording. Tab b has 'Use this one' on each successful column. Tabs c, d and e show the engine and time of the open transcript. For `mark`, `others` are the other successful final transcripts of the same recording, read from the store.

### order-3 BLOCKING: Assigned children, accepted words and word times after a correction have no field to be kept in
Owners: B3, C2, B1, P457. Where: admin/voice-lab/tab.ts, KeptTranscript; VL-C-02, VL-C-06, VL-C-08, VL-D-07, VL-D-09

Why: The child assignment has no field in any table, so VL-C-06 'choice kept' cannot be met with the types given, and a builder may not change tab.ts alone. Accepted words have no field either: overwriting Marked.state with 'sure' would spoil the counts of VL-D-09. Word times after a correction could be re-worked by aligning `corrected` with result.words, but that is fragile for repeated words. Overstated: no row asks for undo to survive a reload (VL-C-04 and VL-C-08), so stored undo steps are not needed.

Do: P457: add to KeptTranscript `edited: (Word & { was: number | null })[] | null` (words after correction; `was` = place in result.words, null for an added word), `accepted: number[]` (places in `marked` the founder settled; `marked` itself is never changed by accepting, so VL-D-09 still counts) and `lines: { from: number; to: number; child: string | null }[]` (places in `edited`, or in result.words when edited is null; B3 moves them when words are added or deleted). `corrected` and `changed` stay and are written by B3 in the same put. Undo steps live in memory only. One sentence in the contract: 'Giving a line to a child stays on the device and is not sent to the AI; tab c says so.' B1 only stores the fields; C2 needs only that sentence.

### order-4 BLOCKING: 'Too noisy' and 'only one engine' are undefined for the list and for the three numbers
Owners: B3, P457. Where: CONTRACT section 9 (LOUD_NOISE, ONE_LISTENER); contract.ts Marked.state; VL-D-01, VL-D-04, VL-D-06, VL-D-09

Why: Section 9 says LOUD_NOISE gives `noisy` only 'together with another reason' and leaves noise alone without a state. VL-D-01 says only 'doubtful ones are underlined and listed'. Read literally, a word heard differently during noise becomes noisy and leaves the list, against ORDER 3d, which lists loud noise among the reasons of the listed words. With one listener every word is doubtful, so VL-D-09 would count every word as marked. No other lane is affected, but B3's tests would lock in the wrong rule.

Do: P457, text only. Section 9: 'LOUD_NOISE at the current strictness always gives `noisy`, alone or with other reasons; all reasons stay listed. Marked = state doubtful or noisy with at least one reason other than ONE_LISTENER. Marked words are underlined, listed and counted in VL-D-08 and VL-D-09. A word whose only reason is ONE_LISTENER stays `doubtful` (never called sure) but is covered by the banner alone.' VL-D-01: 'doubtful and too noisy ones are underlined and listed'. VL-D-06: test noise alone and noise with HEARD_DIFFERENTLY. VL-D-09: 'marked as in section 9; with one listener the page says that nothing compared the words'.

### order-5 BLOCKING: An edited but unsaved prompt can be saved as 'my choice' as if it were the original
Owners: C2, B1, P457. Where: admin/voice-lab/tab.ts KeptFeedback.prompt; contract.ts Choice.prompt; VL-E-09, VL-F-03

Why: KeptFeedback.prompt.id null is unexplained, while Choice.prompt null means the original. C2 writes the row and B1's results.ts saves the choice from it, so an edited, unsaved prompt can be stored silently as the original, and V6.7 reads that. The row does hold the truth: input.instruction is null for the original and the text otherwise. So no new type is needed, only a stated rule. Versions have no update door (same name gives TAKEN), so an id that matched at the run stays right.

Do: P457: a comment at KeptFeedback.prompt and one line in CONTRACT section 5: 'input.instruction null = the original (id null). Text equal to a saved version = that version's id. Any other text = id null, name "Edited, not saved". C2 sets this when the run starts, by comparing texts, never from the version last opened. Text equal to the original is sent as null.' VL-F-04 adds: 'a run with prompt.id null and input.instruction not null cannot be saved as my choice; it says "Save this prompt under a name first"' (B1). When that text is saved later, C2 puts the new id and name into the kept runs with the same text.

### order-6 not blocking: Options of recorders and AI providers lack the required labels, and a cloud AI has no true privacy label
Owners: B1, B2, C1, C2, P457. Where: ACCEPTANCE VL-A-01, VL-B-01, VL-E-01; contract.ts Option.sound

Why: ORDER 4 says 'Every option shows' status, privacy, cost and free limit. Only VL-B-01 (engines) demands it; VL-A-01 covers only 'not offered and says why', and VL-E-01 names none. Option.sound for a cloud AI is truthfully 'stays', so a shared label would read 'sound stays on this phone' while the words leave. The types already hold status, cost, limit and service, so this is a gap in acceptance and wording and can be cured while they build.

Do: No new field: for kind 'feedback' the label follows from `service`. P457 adds to CONTRACT section 1: 'The option label in ui.ts (B1) is used by tabs a, b and e and shows status with reason, privacy, cost and limit. Feedback with a service: "Your words leave this phone, names hidden. The sound stays." Feedback without a service: "Nothing leaves this phone." An option that is not ready cannot be started.' Extend VL-A-01 (B1) and VL-E-01 (C2) with 'shows status with reason, privacy label, cost and free limit'. C1 has nothing to change; C2 fills cost and limit in feedback/list.ts.

Refuted: 'Compare two versions' covers only the texts of the prompts, not what they produce

