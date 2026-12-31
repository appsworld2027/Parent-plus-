# Voice lab: acceptance

Status: IN FORCE, 30 Dec 2026 (P458; changed by P464 after the review), from [ORDER.md](ORDER.md). How it is built: [CONTRACT.md](CONTRACT.md). IDs are permanent. Lane B: page, recorders, engines on the phone, device store. Lane C: server, database, cloud engines, AI feedback, prompt record.
Proof: Unit and Integration = vitest with made-up services; DB = a throwaway database; E2E = real Chromium with a fake microphone and invented sound. Each row is a row of [SCENARIOS.csv](SCENARIOS.csv) with the same ID. A real phone, Safari and a real voice are tested by the founder and reported apart; until then they are NOT RUN.

## A Recording (tab a)
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-A-01 | Choose Standard, Voice focus or Raw; each says in one line what it does; one the phone cannot do is not offered and says why; status, privacy label, cost and free limit | E2E: Chromium with a fake microphone; asked settings read from the call | B |
| VL-A-02 | Record, Pause, Stop and play back; pauses do not count in the length | E2E: invented sound, length within 0.3 s | B |
| VL-A-03 | A live level moves; "Come closer" shows when it is too quiet or too noisy for 2 seconds, and goes away | Unit: levels made by hand | B |
| VL-A-04 | "Use a sound file": a WAV, M4A or MP3 becomes a recording like any other | E2E: three small invented files | B |
| VL-A-05 | A file that is no sound, or a video without sound: "This file is not a sound that can be read"; nothing is kept | E2E: text file and empty file | B |
| VL-A-06 | A reload in the middle: the recording is offered again and lacks at most 3 seconds | E2E: reload after 10 s, length compared | B |
| VL-A-07 | A call or a pulled headset ends the recording; what was said is kept and the page says so | E2E: track ended, and muted for 2 s | B |
| VL-A-08 | Microphone refused, or none: plain words, "Use a sound file" still works | E2E: permission denied; no device | B |
| VL-A-09 | Recording stops by itself at 3 minutes; all of it plays | E2E: 3 minutes, clock sped up where the browser allows | B |
| VL-A-10 | Phone full: what was saved stays, the page says "no room left" and stops | Unit: store refuses the write | B |
| VL-A-11 | Quality report after each recording: length, seconds missing, too quiet, too loud, background noise, processing really on ("the phone does not say" where so) | Unit: invented sound with known gaps, clipping and noise | B |
| VL-A-12 | "Compare recorders": the same sentence with each recorder, played side by side; one that fails does not stop the rest | E2E: three recordings, one refused | B |
| VL-A-13 | Offline: recording and playing work as usual | E2E: network cut | B |
| VL-A-14 | Leaving the tab or signing out while recording gives the microphone back | E2E: track state is ended | B |
| VL-A-15 | Before the first recording the tab says what to do | E2E: empty store | B |

## B Live transcript (tab b)
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-B-01 | Every engine shows Ready, Needs download, Needs key or Not on this phone, with the reason; "sound stays" or "sound leaves this phone"; cost and free limit | Unit: each state from a made-up option | B |
| VL-B-02 | Words appear while I talk with an engine that can; others say "after Stop" | E2E: stand-in live engine | B |
| VL-B-03 | Seconds to the first word, and how far the words lag behind | Unit: clock by hand | B |
| VL-B-04 | The final transcript stands beside the live one, differences marked not by colour alone | E2E: two texts with 3 differences | B |
| VL-B-05 | "Run all": the same recording through each chosen engine, side by side; each shows its own progress | E2E: the same bytes reach every engine | B |
| VL-B-06 | One engine fails, is full or slow: its column says so, the others finish | E2E: one of each failure | B |
| VL-B-07 | I type what was said: wrong words %, names right, invented words, time | Unit: texts with counted mistakes, English and Hindi | B |
| VL-B-08 | Nothing typed: these numbers are left out, never shown as 0 | Unit: empty text | B |
| VL-B-09 | No speech: "No speech was heard", no invented sentence; a silent recording is not sent and costs nothing | Integration: silent WAV, count unchanged | C |
| VL-B-10 | Offline: phone engines run, also when tab b is first opened then; one whose program is not loaded says that it needs a connection and never blames the phone; cloud engines say "No connection" and send nothing | E2E: network cut | B |
| VL-B-11 | A model downloads once, with size before and progress; stopped, it goes on or starts again; a file with another hash is refused | E2E: small invented file, broken file | B |
| VL-B-12 | On-phone engines send no sound: not one request while they run | E2E: every request of the page is listed; a fetch out of the worker is refused | B |
| VL-B-13 | The browser's own speech service says "sound may leave this phone" before first use | E2E: label seen before the start | B |
| VL-B-14 | A second tap while it runs does not start it twice; Stop ends the run | E2E: double tap, stop | B |
| VL-B-15 | Recording longer than an engine takes: said before it is sent | Unit: mostSeconds | B |

## C Review (tab c)
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-C-01 | Play with the transcript following; the word now heard is marked | E2E: word and time compared at 3 places | B |
| VL-C-02 | Tap a word and hear that moment; an estimated place says "about here" | E2E: player's second within 0.3 s for a timed word | B |
| VL-C-03 | Speeds 0.75, 1, 1.25, 1.5 | E2E: player's rate | B |
| VL-C-04 | Correct, delete and add words; undo step by step to the first text | Unit: 20 changes and back | B |
| VL-C-05 | "You changed N words", counted against the engine's text, not by taps | Unit: change and change back is 0 | B |
| VL-C-06 | Give a line to a child of my list, or to nobody | E2E: choice kept | B |
| VL-C-07 | Hindi letters / English letters changes letters only; switching back gives the very first text; words already in English letters stay, and the page says so | Unit: there and back on 50 sentences | B |
| VL-C-08 | Corrections are still there after a reload | E2E: reload | B |
| VL-C-09 | No transcript yet: the tab leads to the recording or the transcript | E2E: empty store | B |

## D Doubtful words (tab d)
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-D-01 | Each word is sure, doubtful or too noisy; doubtful and too noisy ones are underlined and listed with the reason in words | Unit: one case for each reason | B |
| VL-D-02 | Two engines differ: both wordings stand there | Unit: pairs of texts, English and Hindi | B |
| VL-D-03 | Whisper's own score alone never makes a word sure or doubtful; the page says why | Unit: scores 0 and 1 give the same marks | B |
| VL-D-04 | Only one engine listened: one banner "nothing checks it", no word is called sure | Unit: no second text | B |
| VL-D-05 | A word close to a listed name is marked and shows the name; the name itself is not | Unit: names of the shared tests | B |
| VL-D-06 | Loud noise at that second is a reason | Unit: loudAt by hand, noise alone and noise with another reason | B |
| VL-D-07 | Tap to hear; accept, take the other wording, or type; the list gets shorter | E2E: all three | B |
| VL-D-08 | A slider for strictness; stricter never marks fewer words; it works with the keyboard | Unit: five steps on the same texts | B |
| VL-D-09 | After corrections: wrong words marked, wrong words not marked, right words marked for nothing | Unit: counted by hand | B |
| VL-D-10 | No doubtful word: "Nothing is marked" and what that does not prove | E2E: two equal texts | B |
| VL-D-11 | A wording taken or typed that runs over the end of a line, or adds words there: the page asks where the line ends, shows both lines, and guesses nothing. No word is taken twice | Unit: many random texts, each word in its own line, undo to the first text. E2E: ask, answer, back, reload, undo | B |
| VL-D-12 | Several engines listened: the second listener chosen in the tab Live transcript checks if it has run, else always the same one; the page names it and those not compared | Unit: three orders of finishing. E2E: three engines | B |

## E AI feedback and the prompt (tab e)
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-E-01 | Choose one or more providers and run them on the same transcript, side by side; "Fixed rules" works without AI and offline; status, privacy label, cost and free limit | E2E: two stand-ins and the rules | C |
| VL-E-02 | Coach version, parent version, one line per child with its exact words, next step, "not sure about" | Unit: recorded answer | C |
| VL-E-03 | A line whose words are not in the transcript is not among the results; it is listed as dropped, with the reason | Unit: one case for each reason of DROPS | C |
| VL-E-04 | A line about another child than its words is dropped | Unit: two children in a sentence | C |
| VL-E-05 | "See what was sent": instruction, inputs, transcript with names hidden, answer form, model, settings, raw answer, what we removed, time and size | E2E: every part is on the page | C |
| VL-E-06 | What is shown is exactly what was sent | Integration: call caught at the far end equals sent[].body, letter by letter, for each provider, also when it fails | C |
| VL-E-07 | No name of my list goes out: not in words, subject, class, skills or a prompt | Integration: names in every field, Latin, Hindi and Urdu letters, with endings, in an address; body searched | C |
| VL-E-08 | Names stand in the results again on my phone | Unit: labels put back | C |
| VL-E-09 | Edit the prompt and run again; the original is always one tap away; the live app's prompt does not change | Integration: SORT_SYSTEM and live functions untouched | C |
| VL-E-10 | A prompt with a listed name is refused and the word is shown; "may" does not block when a child is called May | Unit: both cases; Urdu letters, an address, MiraShah; "Write for Indian parents" is allowed | C |
| VL-E-11 | Versions with a name: save, open, compare two with the differences marked, delete | E2E: two versions | C |
| VL-E-12 | Same name twice, 50 versions, deleted elsewhere, in use: plain words, the text I typed stays | Integration: each refusal | C |
| VL-E-13 | Rate Good, OK or Bad with a note; it is there after a reload | E2E: reload | C |
| VL-E-14 | Full, slow, no key, unusable answer, offline: plain words, what was sent stays readable, run again | Integration: one of each | C |
| VL-E-15 | Sentences about harm are not sent and are listed as kept back | Unit: sentences of the shared tests | C |
| VL-E-16 | All that was said is kept back: "Nothing was left to send"; no request is used | Integration: count unchanged | C |
| VL-E-17 | No transcript yet: the tab says what to do first | E2E: empty store | C |

## F Results and my choice
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-F-01 | A table of all runs with recorder, engine, time, wrong words %, rating; on a phone it is a list of cards | E2E: five runs, width 320 | B |
| VL-F-02 | Export as CSV without sound, with the lines for each child, next step, not sure about and dropped lines with the reason; a cell that begins with =, +, - or @ is made harmless | Unit: file read back | B |
| VL-F-03 | "Save as my choice" for recorder, transcript, second listener, AI and prompt version; says that nothing changes for coaches | Integration: saved, read again after a new sign-in | B |
| VL-F-04 | An option that is not ready, or an edited prompt without a name, cannot be saved as my choice | E2E: button and reason | B |
| VL-F-05 | Delete one takes its sound, transcripts and feedback; Delete all empties the device; both ask once | E2E: store is empty afterwards | B |
| VL-F-06 | No run yet: the page says so, and export is off | E2E: empty store | B |

## G Options, server and limits
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-G-01 | At most 20 requests a day for each service, counted before the call; the 21st is not sent | DB: 21 calls; two at the same time for the last one | C |
| VL-G-02 | Every call counts, also a second question to the same service; a failed one stays counted | Integration: calls caught equal the count | C |
| VL-G-03 | What is left today stands on the page and changes after each run | E2E: number after a run | B |
| VL-G-04 | A new UTC day begins at 20 again | DB: two days | C |
| VL-G-05 | A missing key or a missing no-storage promise: "Needs key" with the reason; nothing is sent; the page still opens | Integration: each setting missing | C |
| VL-G-06 | Sarvam is built, tested with recorded answers and shows "Needs key" | Integration: recorded answer; no call without a key | C |
| VL-G-07 | Sound that is too large, too long, no WAV or a video is refused before anything is sent | Integration: one of each | C |
| VL-G-08 | A slow service ends with "took too long" before the page gives up | Integration: service that never answers | C |
| VL-G-09 | The live app's requests to its services are byte for byte as before | Unit: tests/v66-ai-services.test.ts unchanged and green | C |
| VL-G-10 | A new provider needs one file and one line | Unit: stand-in added to a list appears in options | C |

## H Access, keys and privacy
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-H-01 | A coach, a parent and a signed-out visitor are refused by every one of the nine doors, and nothing is counted or sent | Integration: 9 doors by 3 persons; the ninth, `class-summary`, in `tests/class-listener/summary/server.test.ts` | C |
| VL-H-02 | They are refused by the database too; no table can be read or written directly | DB: every role on every table and function | C |
| VL-H-03 | Not an admin on the page: refused, tabs not loaded | E2E: library_admin_check false | B |
| VL-H-04 | Session ended in the middle: sign in again, recordings are still there | E2E: 401 during a run | B |
| VL-H-05 | No key, account or organisation number reaches the browser; service addresses stand only in "See what was sent" | Unit: built files, and every answer searched | C |
| VL-H-06 | No sound, transcript, name, sent prompt or raw answer is stored or logged on the server | Integration: database calls and console listed during a full run | C |
| VL-H-07 | The names list reaches the database in no call, also when a prompt is refused | Integration: arguments of all database calls | C |
| VL-H-08 | The page says: adults' voices and invented names only | E2E: text seen before the first recording | B |
| VL-H-09 | The header opens WebAssembly, playback and the model address only for the page; its worker reaches no address; the other Admin pages keep theirs | Unit: exact text and order of the rules; curl on the preview | B |
| VL-H-10 | The built files are those of the source | Unit: built again and compared | B |
| VL-H-11 | Words from services, files and the database are shown as text, never as HTML | E2E: a name and an answer with tags | B |

## I Widths, keyboard, screen reader, existing pages
| ID | What the founder sees | Proved by | Lane |
|---|---|---|---|
| VL-I-01 | Widths 320, 360, 390, 430 and 1280: nothing cut off, no sideways scrolling, buttons at least 44 pixels | E2E: every tab at every width | B |
| VL-I-02 | Everything works with the keyboard; focus is visible and does not get lost after a run | E2E: tabs with arrow keys, one full round | B |
| VL-I-03 | Tabs, level, progress and messages are named and read out; the level is not read ten times a second | E2E: axe on every tab, no serious fault | B |
| VL-I-04 | Doubt, difference and state are never shown by colour alone | E2E: text or sign beside each | B |
| VL-I-05 | Tab e meets the four lines above | E2E: the same checks on tab e | C |
| VL-I-06 | My inputs are there after a reload; too long or too many: said at the field | E2E: reload; 31 names | B |
| VL-I-07 | Links between Wording, Courses and Voice lab work both ways | E2E: three pages | B |
| VL-I-08 | Existing Admin, voice and header tests pass; none is weakened | Unit: the test files unchanged except for added tests | B |

## Phone test by the founder (10 minutes, after the first preview)
The script covers a to e on a real phone: record with each recorder, lock the phone in the middle, run all engines, correct three words, look at the marks, run feedback, open "See what was sent". P457 writes it with the preview link. Status: NOT RUN.
