# Class listener: acceptance

Status: DRAFT, 31 Dec 2026 (P514), until the independent look. Requirement: [ORDER.md](ORDER.md), which wins over this list. How it is built: [CONTRACT.md](CONTRACT.md). Phone steps: [PHONE_SCRIPT.md](PHONE_SCRIPT.md). Sums: [COST.md](COST.md). IDs are permanent; each row is a row of [SCENARIOS.csv](SCENARIOS.csv) with the same ID.

**How a row is proved.** *Robot*: an automatic test on a computer (Unit, Component, Integration, Source = a search through the code, Build = the finished file is opened, Review = a person other than the builder reads it). *Emulator*: a pretend Android phone, fed from a sound file. *Phone*: a step of the phone script, done by the founder. "-" means that this way proves nothing here. The three are reported apart: green on an emulator never counts as phone-tested.

**Status of every row: NOT RUN.** Tests for CL-J-01 to CL-J-07 exist; their result is recorded by whoever runs them for the exact commit, not here.

## A Recording a full hour
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-A-01 | One tap starts the class, one tap stops it | Component: one press, one call | start and stop | 9, 13 | NOT RUN |
| CL-A-02 | A full hour is recorded: 60 minutes on the clock are 60 minutes of sound, and the pieces join without a gap | Unit: the pieces of an hour follow one another to the sample | an hour from a sound file, length and joins compared | 27, 34 | NOT RUN |
| CL-A-03 | It goes on with the screen locked and while other apps are used | - | the whole hour locked; another app in front | 10, 28, 29 | NOT RUN |
| CL-A-04 | The system's recording notice is visible the whole time; when notifications are refused the app says what that means | Unit: refused | notice read while locked and unlocked | 10, 28 | NOT RUN |
| CL-A-05 | Sound is saved in pieces of about 5 seconds, compressed (about 15 MB an hour), each safe on the phone before the next | Unit: index and pieces agree | files listed during the hour, size of the hour | 34 | NOT RUN |
| CL-A-06 | App killed or crashed: at most one piece (about 5 seconds) is lost; opened again, the class is there, can be played, and the app says when and why it stopped | Unit: half-written last piece and last line | killed in the middle, reopened, end compared | 16, 17 | NOT RUN |
| CL-A-07 | An incoming call: the recording goes on afterwards or says clearly that it stopped; the seconds without sound are counted as missing, with their place | Unit: silenced stretch | incoming call, answered and ended | 30, 34 | NOT RUN |
| CL-A-08 | Another app takes the microphone (a voice note): the same as with a call, never a silent loss | Unit: silenced stretch, all-zero sound | second app that records | 29, 34 | NOT RUN |
| CL-A-09 | A full phone or a stop by the system: what was recorded is kept, and the app says clearly that it stopped and why | Unit: each reason for a stop has its plain words | full storage; stop from the system's list of running apps | - | NOT RUN |
| CL-A-10 | The app asks for the microphone once. Refused: plain words, nothing is recorded, and the way to the setting is shown | Component: granted, refused, blocked | microphone refused; second start does not ask again | 7, 8 | NOT RUN |
| CL-A-11 | One recording feeds all engines; no engine opens the microphone | Source: one place opens it; Unit: two engines get the same samples | system's list of microphone users shows one | - | NOT RUN |
| CL-A-12 | A slow, stuck or crashed engine never holds up or damages the recording; it catches up from the files | Unit: an engine that never answers | engine stopped in the middle of the hour | - | NOT RUN |
| CL-A-13 | No network: recording and words on the phone go on as before | - | no network during the hour | 11, 12, 31 | NOT RUN |
| CL-A-14 | Low battery until the phone turns off: what was recorded is kept but for at most one piece, and at the next start the app says clearly that it stopped and why | Unit: stop because of the battery has its plain words | battery set to nearly empty, then switched off in the middle of a class | 41 | NOT RUN |

## B Words on the phone, during the class
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-B-01 | Shruti, Android's recogniser and IndicConformer can be chosen; one that only needs a download looks available and has one button that gets it and then chooses it; one that cannot run is grey with the reason and stands below; engines of the other kind of phone stand in one small line; languages are named in plain words, never as codes. With Hindi, IndicConformer’s row says it made fewer mistakes than Shruti in our tests; the screen says to keep the phone near the coach and that English is only for a class without any Hindi; nothing is chosen for the coach | Component: each state of an engine; Unit: order, languages | Shruti grey: no build for this kind of processor | 6 | NOT RUN |
| CL-B-02 | Shruti runs on the phone itself from the recorded sound, in stretches of at most 30 seconds cut at a pause; where she stops writing while the voice goes on, that part is heard again | Integration: the real model on a computer, with the maker's own program; Unit: cuts, the part left out is heard again, noise 10 dB below the voice is not; when that fails, the first words stay | - | 12, 34 | NOT RUN |
| CL-B-03 | Android's recogniser gets the recorded sound as one long session, Hindi and English with switching between them, on Android 14 and newer; older: grey with the reason | Unit: what it is asked for; version too old | if the emulator has one, else not proved here | 25, 26, 40 | NOT RUN |
| CL-B-04 | A recogniser that has INTERNET permission and is not Google's on-phone program is refused with that reason and hears nothing | Unit: Google's, another without and another with the permission | ability read, no sound given | 6 | NOT RUN |
| CL-B-05 | A recogniser that does not read the recorded sound is stopped and turned grey; it never gets the microphone | Unit: pipe that nobody reads | - | - | NOT RUN |
| CL-B-06 | A call pauses Android's words; afterwards they catch up from the files, and the class goes on | Unit: second microphone user appears and goes | incoming call | 40 | NOT RUN |
| CL-B-07 | IndicConformer (Hindi) is offered only when the phone has 700 MB of free memory above the line where Android begins to end apps, and Android does not call its memory low; else grey with the reason | Unit: enough and too little memory | - | 6, H1, H2, H3 | NOT RUN |
| CL-B-08 | A model is downloaded only after a tap, with its progress; one that fails says so and can be tried again; a broken or changed file is refused; no sound and no word is part of the request | Unit: broken file, stopped and gone on; Component: failed, tried again; Source: request has no body | traffic during a download | 6 | NOT RUN |
| CL-B-09 | Silence is skipped by the engine, never by the recording; times stay counted from the start of the class | Unit: long pauses, times compared | words after a pause stand at the right second | 14 | NOT RUN |
| CL-B-10 | Transcript with sound: tapping a word or line plays that moment | Component: right second asked for | played place compared | 14, 35 | NOT RUN |
| CL-B-11 | Doubtful words are marked as in the Voice lab, not by colour alone; an engine that gives no scores says so | Unit: same marks as the lab for the same words | - | 14 | NOT RUN |
| CL-B-12 | The app shows which engine really ran and whether it stayed on the phone: yes, no or not known, never a guess | Unit: each of the three | name of the program read | 6, 14, 26, 38 | NOT RUN |
| CL-B-13 | Words appear during the class, also those spoken while the screen was locked | Component: words that arrive late | words after unlocking | 9, 10, 12 | NOT RUN |
| CL-B-14 | Stretches the engine did not hear are listed with their time and the reason | Unit: gap by call, by failure | gap after the call | 34 | NOT RUN |
| CL-B-15 | The words of each engine are kept apart; a second engine never overwrites the first | Unit: two engines, two files | - | - | NOT RUN |

## C The coach's voice (built after tracks 2 and 3)
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-C-01 | The coach reads three sentences once; a noisy or cut-off reading is refused with a reason | Unit: good, noisy, too short | - | V1, V2, V3 | NOT RUN |
| CL-C-02 | Speech is marked "coach", "not sure" or "other"; nothing is removed because of it | Unit: same words before and after | - | V4, V5 | NOT RUN |
| CL-C-03 | The voice sample stays on the phone and can be deleted by itself | Unit: folder empty afterwards | traffic while reading and marking: none | V3, V6 | NOT RUN |
| CL-C-04 | Measured with and without it: wrong child, invented lines, share found, for each | Integration: the test classes, twice | - | V5 | NOT RUN |
| CL-C-05 | Until it is built, it is grey with "not built yet" | Component: part missing | - | 6 | NOT RUN |

## D Automatic summary
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-D-01 | After Stop the summary is made without a question to the coach | Component: no further press | summary after the hour | 13, 15, 33 | NOT RUN |
| CL-D-02 | It uses the words with their times, class name, plan, skills and the children's names | Unit: each reaches the step that needs it | - | - | NOT RUN |
| CL-D-03 | (a) Class summary: what was done, what worked, what was hard | Integration: test classes | - | 15, 35 | NOT RUN |
| CL-D-04 | (b) Each child: only what was really said, with the exact words, and a tap plays that moment | Integration: test classes; Component: right second | played place compared | 15, 35 | NOT RUN |
| CL-D-05 | (c) Important moments: safety, an injury, a child upset, a first success. They come from rules on the phone, never from an AI. Praise or a first success that the coach takes back or moves to another child in anything said within 4 seconds, whatever stands in between and also when it is said to the whole group, does not stand for the first child, nor does any other line about that child but a plain instruction, and its words are listed | Integration: test classes; Source: no AI is asked for them | - | 15, 35 | NOT RUN |
| CL-D-06 | (d) To do and ideas for the next class | Integration: test classes | - | 15, 35 | NOT RUN |
| CL-D-07 | (e) A parent draft for each child with enough evidence, and none for the others **Left out for now (contract 27): tested with the switch on; off, the phone shows the reason.** | Integration: test classes, both lists of children | - | 15, 35 | NOT RUN |
| CL-D-08 | (f) "Nothing heard about" lists every child not mentioned; a name only called out in a roll call counts as nothing heard. A child whose name can be read in a moment that is shown is never listed here, also when the moment is about nobody for sure | Integration: test classes; Unit: roll call | - | 15, 35 | NOT RUN |
| CL-D-09 | "Good, well done!" without a name is never given to a child | Integration: test classes with this trap | - | 15 | NOT RUN |
| CL-D-10 | No guessing, no scores, no comparison of children | Integration: test classes with these traps | - | 15, 35 | NOT RUN |
| CL-D-11 | A line without a source in the words is dropped, and is listed as dropped with the reason. What was heard and stands under no line has its time there and a tap to hear it | Unit: no quote, false quote, other child | - | 15 | NOT RUN |
| CL-D-12 | Two steps: the phone picks the passages that matter (names, skills, praise, correction, safety, plan); the AI writes from those only | Unit: what is not picked is in no request | - | - | NOT RUN |
| CL-D-13 | Gemma 4 on Cloudflare, GPT-OSS 120B on Groq and fixed rules without AI can be chosen and compared; each summary shows which one wrote it. The rules are the default and the free AIs carry the word Experiment. A line of an AI is added and never replaces one of the rules; the same words stand once, as the line of the rules **Left out for now (contract 27): tested with the switch on; off, the phone shows the reason.** | Component: each choice; Integration: right model asked | rules without network | 5, 37 | NOT RUN |
| CL-D-14 | The phone's own AI is offered only where it exists and its Hindi is good enough; else grey with the reason | Unit: missing, no Hindi | grey | 6 | NOT RUN |
| CL-D-15 | The exact prompt sent can be read, and equals letter by letter what left the phone, also when the request failed **Left out for now (contract 27): tested with the switch on; off, the phone shows the reason.** | Integration: call caught at the far end | - | - | NOT RUN |
| CL-D-16 | Names are hidden before any text leaves the phone, and hidden again by the server; a passage with an unknown word where a name would stand stays on the phone | Integration: names in every field, in Latin and Hindi letters | body of the request searched | - | NOT RUN |
| CL-D-17 | AI full, slow, offline or without a usable answer: the rules answer and a note says so in plain words | Integration: one of each | no network | - | NOT RUN |
| CL-D-18 | Everything is called a draft; nothing is saved to a child or sent to a parent, and no button offers it | Source: no such address or call; Component: "Draft" is there | - | 15 | NOT RUN |
| CL-D-19 | One class is one request of under 4,500 tokens in and 3,000 out, silent thinking included. A quote has at most 12 words, word for word from its passage, and the screen shows the whole utterance beside it. An answer that is cut off keeps its complete lines beside all those of the rules, and a note says so | Unit: requests of the three one-hour classes counted; quotes of 12 and 13 words; an answer cut off in the middle of a line; Component: whole utterance beside the quote | - | 35, 38 | NOT RUN |
| CL-D-20 | The summary's door on the server admits founders only and counts at most 20 requests a day for each service; the existing eight doors do not change | Integration: coach, parent, signed out; 21st request; existing door tests | - | - | NOT RUN |
| CL-D-21 | Sentences about safety, injury or an upset child are not sent to an AI | Integration: such sentences in the test classes, body searched | - | 15 | NOT RUN |
| CL-D-22 | Summaries of different engines and AIs are kept apart; none overwrites another | Unit: two engines by two AIs | - | - | NOT RUN |

## E What leaves the phone
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-E-01 | No sound leaves the phone except the piece that was tapped to compare | Unit: sound without a tap is refused | all traffic of the hour recorded: no request with sound | - | NOT RUN |
| CL-E-02 | The traffic of the hour holds only sign-in, its renewal, the list of engines and a model download that was tapped, unless a summary or a tapped piece is sent | - | all traffic of the hour listed and named | - | NOT RUN |
| CL-E-03 | Only the gate may reach a network, native code included; the one exception is a model download, which only receives | Source: every file of the app searched | - | - | NOT RUN |
| CL-E-04 | One tap sends one piece once: exactly the chosen seconds and engines; a second use is refused | Unit: used twice, other seconds, other engine | request after one tap, length of its sound | 36 | NOT RUN |
| CL-E-05 | No cloud backup and no move from phone to phone takes recordings, words or the voice sample along | Build: the finished APK says so for both ways | backup asked for, nothing in it | - | NOT RUN |
| CL-E-06 | No sound, transcript or name is in the database, in storage or in a log, on the server or on the phone | Integration: database calls and log lines of a full run searched | phone's log of the hour searched | - | NOT RUN |
| CL-E-07 | The app says before the first class: adults and invented names only, no real class with children | Component: text is there | - | 5 | NOT RUN |
| CL-E-08 | No secret key is inside the APK | Build: finished file searched | - | - | NOT RUN |

## F Founder comparison
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-F-01 | Only a founder with the Admin sign-in of the Voice lab gets in; others are refused by the server too | Integration: coach, parent, signed out | not signed in | 36 | NOT RUN |
| CL-F-02 | All engines work on the same recording: Android's, Shruti, IndicConformer on the phone; Whisper on Cloudflare, Whisper on Groq and Saaras in the cloud | Integration: same seconds reach each | - | 36 | NOT RUN |
| CL-F-03 | A piece of up to 3 minutes is chosen from the hour, 30 seconds for Saaras; longer is not possible | Unit: 180 and 181 seconds, 30 and 31 | - | 36 | NOT RUN |
| CL-F-04 | Before sending, the screen says "This piece leaves your phone"; without the tap nothing is sent | Component: words, no call before the press | traffic before and after the tap | 36 | NOT RUN |
| CL-F-05 | Side by side: play the piece, each transcript follows the sound, differences marked, doubtful words, seconds taken, free or paid, stays or leaves the phone | Component: each of the seven | - | 36 | NOT RUN |
| CL-F-06 | What was really said can be typed; then each engine shows wrong words % and names right; nothing typed: these are left out, never 0 | Unit: counted by hand, English, Hindi, Hinglish; empty | - | 36 | NOT RUN |
| CL-F-07 | A winner can be picked and changed | Component: one winner a piece | - | 36 | NOT RUN |
| CL-F-08 | All results stand in one table on the phone; the export holds no sound | Unit: file read back, no sound in it | after a restart still there | 36, 39 | NOT RUN |
| CL-F-09 | An engine that cannot run on this phone is grey with the reason; Saaras is grey while its key is missing | Component: each reason | Shruti grey | 36 | NOT RUN |
| CL-F-10 | One failing engine never stops the others | Component: one fails, one is slow, one is full | - | - | NOT RUN |
| CL-F-11 | The cloud engines use the existing voice-lab function and its limit of 20 a day for each service; what is left is shown | Integration: number after a run, 21st refused | - | 36 | NOT RUN |
| CL-F-12 | The sound file cut for a comparison is removed when the last engine is done with it, also when one failed; the class itself stays whole, and no other file can be removed this way | Unit: all done, one failed, name of another file refused | files listed after a comparison | - | NOT RUN |

## G Test report and ratings
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-G-01 | After each class: minutes recorded and missing, battery used, heat warnings, memory, time until the summary was ready, engine used, words marked doubtful, AI requests and their size | Unit: each figure from a made-up class | report after the hour | 18, 38 | NOT RUN |
| CL-G-02 | What was not measured says "not measured", never 0 | Unit: each missing figure | - | 18, 38 | NOT RUN |
| CL-G-03 | Each line of a summary can be rated right, wrong or wrong child, and a missing one can be added; ratings are still there after a restart | Component: all four | reopened | 15, 35 | NOT RUN |
| CL-G-04 | Ratings belong to one summary: apart for each engine and each AI | Unit: two by two | - | 37 | NOT RUN |
| CL-G-05 | The export holds no sound | Unit: file read back | - | 19, 39 | NOT RUN |

## H Screens
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-H-01 | Six screens and no more: Start class, Listening, Summary, Transcript with sound, Compare, Report; sign-in stands around Compare | Component: ways between them | each opened | 6 to 19 | NOT RUN |
| CL-H-02 | Start class asks for class, names, engine and AI; what is missing is said at the field | Component: empty, double name | - | 6 | NOT RUN |
| CL-H-03 | Listening shows the time, the level and the last words, and says so when the microphone is taken | Component: each state | during the call | 9, 30 | NOT RUN |
| CL-H-04 | Delete one takes the sound, words, summaries, ratings and results of that class and of no other; it asks once | Unit: folder gone, others whole | files listed | 20 | NOT RUN |
| CL-H-05 | Delete all takes every class and the coach's voice sample; it asks once | Unit: both folders empty | files listed | 42 | NOT RUN |
| CL-H-06 | Nothing recorded, nothing said or nothing chosen yet: each screen says so and what to do; no speech gives no invented sentence | Component: each screen empty; Unit: silent class | silent sound file | - | NOT RUN |
| CL-H-07 | Readable with large letters and with the screen reader; nothing is told by colour alone | Component: names and roles; Review | largest letters | - | NOT RUN |

## I iPhone
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-I-01 | Everything except the native part is shared between both phones | Source: no second copy of a screen, summary or gate | - | - | NOT RUN |
| CL-I-02 | It compiles on a free Mac runner; the job fails when the recorder or the hearing part is not linked | Build: job on the exact commit | - | - | NOT RUN |
| CL-I-03 | Apple's SpeechTranscriber and DictationTranscriber are both built; the languages are read from the phone and it shows whether Hindi is there | Build: both compiled; Unit: list with and without Hindi | - | needs the installed app | NOT RUN |
| CL-I-04 | Recordings and the voice sample are left out of the iPhone's backup | Source: both folders marked | - | needs the installed app | NOT RUN |
| CL-I-05 | Nothing is paid for the iPhone; the founder is told about the 99 USD account when the Android numbers are here | Review: record of the report | - | - | NOT RUN |

## J The examination: twelve invented classes
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-J-01 | At least 10 invented classes in English, Hindi and Hinglish with the right answers written beforehand: twelve, three of them an hour long, and their answers stand in the text | Unit: cases.test.ts | - | - | NOT RUN |
| CL-J-02 | The scorer passes a good summary | Unit: score.test.ts, "a good summary" | - | - | NOT RUN |
| CL-J-03 | The scorer sees a line on a wrong child | Unit: score.test.ts, "a wrong child" | - | - | NOT RUN |
| CL-J-04 | The scorer sees an invented line | Unit: score.test.ts, "an invented line" | - | - | NOT RUN |
| CL-J-05 | The scorer sees a step into a trap | Unit: score.test.ts, traps | - | - | NOT RUN |
| CL-J-06 | The scorer sees what is missing: important moments, parent drafts, "Nothing heard about" | Unit: score.test.ts, missing things | - | - | NOT RUN |
| CL-J-07 | The scorer refuses answers that belong to another class, and leaves to a person what a machine cannot decide | Unit: score.test.ts, the rest | - | - | NOT RUN |
| CL-J-08 | All twelve classes, for each AI and for the rules: 0 lines on a wrong child, 0 invented lines | Integration: real summary, scorer's table for each AI | - | - | NOT RUN |
| CL-J-09 | The share of important moments found is reported for each class and each AI, with the missed ones by name | Integration: same table | - | - | NOT RUN |
| CL-J-10 | The right answers were checked by somebody who did not see them, the two partly read hours first | Review: second look, differences settled by the text | - | - | NOT RUN |
| CL-J-11 | Every line that the scorer leaves to a person was read; until then its class is not passed | Review: verdict for each line | - | - | NOT RUN |

## K The build, the live app and the end of the work
| ID | What must be true | Robot | Emulator | Phone | Status |
|---|---|---|---|---|---|
| CL-K-01 | "Coach Plus Preview" is an app of its own with its own package name and stands beside the live app | Build: name and package read from the APK | both installed | 4 | NOT RUN |
| CL-K-02 | The live app does not change: its settings, packages, screens and finished bundle are byte for byte as before, and its microphone block stays | Build: compared with the parent branch | - | - | NOT RUN |
| CL-K-03 | `android-preview.yml` gives an APK that installs on a real phone | Build: job on the exact commit | installs and opens | 1 to 4 | NOT RUN |
| CL-K-04 | On one build: an hour from a sound file, screen locked, app killed and reopened, an incoming call, no network, microphone refused | - | all six, one report | - | NOT RUN |
| CL-K-05 | Tests were written first; an independent reviewer says MERGE on the exact commit; the full run is green; merged into `pilot/development` | Review: commits, verdict, run, merge | - | - | NOT RUN |
| CL-K-06 | No existing test is skipped, deleted or weakened | Review: changes to existing tests read | - | - | NOT RUN |
| CL-K-07 | No paid service is used | Review: services listed | - | - | NOT RUN |
| CL-K-08 | The sums: how many one-hour classes a day fit the free limits, what 300 a day cost, from measured text sizes | Review: COST.md counted again with the real requests | - | 38 | NOT RUN |
| CL-K-09 | The founder's report in plain English: APK link, how to install, 10-minute and 1-hour test, robot-tested and phone-tested apart, what is NOT RUN | Review: read against this row | - | - | NOT RUN |
| CL-K-10 | An option that failed twice is left out, with the reason | Review: list of options left out | - | - | NOT RUN |
| CL-K-11 | The 10-minute and the 1-hour test pass on the Samsung M36 | - | - | 1 to 42 with V1 to V6 and H1 to H3, M36 | NOT RUN |
| CL-K-12 | The same on the OnePlus | - | - | 1 to 42 with V1 to V6 and H1 to H3, OnePlus | NOT RUN |

## Where the order leaves something open
Named, not filled in. None of them stops the building.
| Gap | What this list does until it is decided |
|---|---|
| No share of important moments is demanded, only that it is reported | CL-J-09 reports; it has no pass mark |
| No limit for battery, heat, memory or the time until the summary is ready | CL-G-01 reports; it has no pass mark |
| "At most a few seconds" lost | Read as one piece, about 5 seconds (CONTRACT, decision 2) |
| "Enough evidence" for a parent draft | Set for each test class by hand in its answers; no general rule is written down |
| "Only if its Hindi is good enough" (the phone's own AI) | No measure exists; it stays grey until one does |
| "If the phone has the memory" (IndicConformer) | The amount is set by the track that builds it, from a measurement |
| The model of the OnePlus is not known | Its steps are written for any OnePlus with Android 14 or newer |
| Order: summary from the words "that matter", safety among them; contract: safety words never go to an AI | The contract is followed: rules on the phone write (c) (CL-D-05, CL-D-21) |
| The limits of one request are tight for a full hour | Decided 31 Dec 2026 (CONTRACT, decision 8): 4,500 tokens in, 3,000 out, short quotes, and the rules fill what is cut off (CL-D-19). Whether a full hour fits is measured with real requests (CL-K-08) |

The split of CL-J-02 to CL-J-07 was made here from the groups in `score.test.ts`; the tests themselves name them only as one block.
