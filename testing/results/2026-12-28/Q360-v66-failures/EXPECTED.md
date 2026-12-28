# V6.6, failures, sizes and access: what is expected

P360 (lane Q2), 28 Dec 2026. **Written before any probe of this lane was run.** Lines 5, 11, 12, 14 and 15 of section 12. Source: [10-V6.6-CHANGES.md](../../../../docs/product/coach-v6/10-V6.6-CHANGES.md) on `v6.6/join` 152bf7215, sections 4.2, 4.3, 4.6, 4.7, 5, 6.5a, 7, and the prototype `coach-plus-v6.html`. P351's rows (`Q351-v66-acceptance/EXPECTED.md`) are the broad ones; these go deeper and name them under "Ref". Defects 15100 to 15149.

"By": **M** a machine · **D** a disposable database · **P** only a person with a real phone · **M+P** both. Sizes: 320, 360, 390, 430 wide, 640 high where nothing else is said. Time limits are the master's: 15 s for sorting.

## A. The AI fails (12.11, 4.7)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| A1 | 11-1 | Coach | Review, written words, Prepare; sorting switched off | The check step opens with the fixed rules' lines; Save works; nothing says that something broke | M |
| A2 | 11-1 | Coach | Sorting answers "limit used up" | As A1, at once | M |
| A3 | 11-1 | Coach | Sorting never answers | The fixed rules' lines at most 15 s after the words; a late answer changes nothing the coach has touched | M |
| A4 | 11-1 | Coach | Sorting refused (403), broken (500), connection cut | As A1 | M |
| A5 | 11-1 | Coach | Sorting answers with no JSON, an empty body, a list of wrong shape, null, 200 lines | No white page, no error of the page; the fixed rules' lines; nothing invented | M |
| A6 | 11-2 | Coach | Talk, Prepare; turning into words off, full, 500, broken answer | "We couldn’t prepare that just now", "Nothing is lost", Try again and Write it instead; the sound is still there and can be played | M |
| A7 | 11-2 | Coach | Turning into words never answers | It ends by itself with A6's words; the coach is never locked in a waiting page, Close works | M |
| A8 | 47-2 | Coach | Turning into words answers with no words, only spaces | "We couldn’t hear any words", record again, write; no line made up | M |
| A9 | 4.7 | Coach | Record a video, Fill in the notes: off, full, slow, 403, 500, broken answer | "AI is busy or your limit is reached" or the prototype's sentence for that case; video and own words stay; Save works with own words | M |
| A10 | 11-1 | Coach | After each failure of A1 to A9: Save | One save, "Saved" says truly where it went | M |
| A11 | 4.7 | Coach | Try again after a failure that is over | Works at the first tap; the words once, not twice | M |

## B. Without a connection (12.12, 4.7)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| B1 | 47-1 | Coach | Offline, open Record, record sound, stop, listen | All of it works without a connection | M |
| B2 | 47-1 | Coach | Offline at Prepare | "You’re offline", "Your words are safe on this phone. Connect, then try again."; Write it instead works; back online Try again works | M |
| B3 | 12-1 | Coach | Offline at Save of a review; back online | Says that it waits; is sent once; one review | M |
| B4 | 12-1 | Coach | B3 with the page closed and opened again before the connection is back | Still waiting, sent once | M |
| B5 | 12-1 | Coach | Offline at Save of a recording (class moment, words) | Waits, sent once; "Saved" does not say more than is true | M |
| B6 | 47-4 | Coach | Offline: tick an activity, untick, tick | The tick is seen at once; after the connection the server has the last state | M |
| B7 | 46-9 | Coach | Offline at "Save and share the picture" | Not sent, not in the outbox, said plainly; nothing lost while the sheet is open | M |
| B8 | 12-1 | Coach | The connection goes between Prepare and its answer | As B2 or the fixed rules; no endless waiting | M |
| B9 | 4.7 | Coach | The phone says online, but nothing answers | As offline: never an endless wait at Save | M |

## C. Lost answer, double tap, two phones (12.12)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| C1 | 12-2 | Coach | Save of a review reaches the server, its answer is lost; the app or the coach saves again | The same review id both times; one review | M |
| C2 | 12-2 | Coach | The same for a recording | The same id both times; one | M |
| C3 | 12-3 | Coach | Two quick taps on Save, in review and in recording; Enter held down | One save | M |
| C4 | 12-3 | Coach | Two quick taps on Prepare, Record, Stop, Fill in the notes, Discard | One request, one recording; no error of the page | M |
| C5 | 12-4 | Coach | A second phone saved the same class first (P0409) | Told that the review changed, the newer one is shown; own words not lost | M |
| C6 | 12-5 | Coach | Two phones save one class at the same moment, 20 times, on the database | One review; the later one is told | D |
| C7 | 12-2 | Coach | Lost answer at "Save and share the picture" | One picture with the parent | M |

## D. The app is interrupted (4.2, 5)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| D1 | 42-9 | Coach | To another app while a video or photo is checked, and back | Picture hidden while away ("Hidden while you are away from this page"), there again after | M |
| D2 | 42-3 | Coach | To another app while recording | Paused or still running, said truly; nothing recorded is lost | M |
| D3 | 42-3 | Coach | Close, Back button, Esc while recording | Paused, "Stop recording?"; Keep recording goes on; Discard turns microphone and camera off | M |
| D4 | 42-3 | Coach | Close, Back, Esc while checking | "Keep this draft?": Finish later, Keep reviewing, Discard | M |
| D5 | 5-6 | Coach | Page closed while recording sound, and while checking; opened again | "You have an unfinished recording"; the words and the sound are there | M |
| D6 | 5-6 | Coach | The same with a photo or video | Only the words, and it says so | M |
| D7 | 42-5 | Coach | The microphone is taken away while recording (track ends, as in a call) | It stops by itself, says so, and what was recorded is there | M |
| D8 | 42-5 | Coach | Microphone refused, absent, no such feature; camera the same | "We can’t use the microphone here" or "camera"; Try again, Choose a file, Write instead; each works | M |
| D9 | 4.3 | Coach | Page closed in the middle of the check step of a review | Home offers to go on; the ticks, changes and words are there | M |
| D10 | 42-16 | Coach | A real call, a locked screen, an unplugged headset | As D7 | P |

## E. The class changes meanwhile (4.7)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| E1 | 47-3 | Coach | The class is cancelled between recording and Save | Saved with that class date | D |
| E2 | 47-3 | Coach | The class date is moved to another day | The review stays with that class; nothing twice | D |
| E3 | 4.7 | Coach | The class is joined into another | Notes, ticks and review follow or stay readable; nothing lost | D |
| E4 | 07-7 | Coach | A child left the class before Save | Kept, also on the child's page | D |
| E5 | 4.7 | Coach | The server refuses because the class is gone or not the coach's any more | A plain sentence; the words are not thrown away silently | M |

## F. The phone's store (5)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| F1 | 5-4 | Coach | No room left: writing to IndexedDB fails | "This phone can’t keep it...", review and recording still possible and saved | M |
| F2 | 5-4 | Coach | IndexedDB absent or refused, as in a private window | As F1; no error of the page | M |
| F3 | 5-4 | Coach | localStorage refuses or is full | No white page; Save online works; offline it does not claim to have kept anything | M |
| F4 | 5-1 | Coach | After each step: what is in localStorage, IndexedDB, caches | No sound, picture or address of one in localStorage or caches; no video or photo in IndexedDB | M |

## G. No way to take a video or photo out (12.5)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| G1 | 05-1 | Coach | Every video, photo and sound on the record sheet: attributes, buttons | No native controls, no download, full screen, casting, picture-in-picture; played inside the page | M |
| G2 | 05-1 | Coach | Context menu, dragging, double click, keys F and P on video and photo | Context menu and dragging stopped; nothing opens | M |
| G3 | 05-1 | Coach | G1 and G2 in WebKit | The same | M |
| G4 | 05-2 | Coach | Long press on a real phone, Chrome and Safari | No menu that saves | P |

## H. Sizes and large text (12.14)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| H1 | 14-1 | Coach | Bottom bar and main button on Home, Classes, Students, Feedback, Class, Student at the four widths | Never cover each other; no scrolling sideways; the last control can be reached | M |
| H2 | 14-1 | Coach | H1 with 200 percent text | The same | M |
| H3 | 14-1 | Coach | Record sheet in each step (choose, ready, recording, write, check, leave, saved) at the four widths, and with 200 percent text | Nothing cut off or covered; the main button in sight or reached by scrolling; no scrolling sideways | M |
| H4 | 14-1 | Coach | Review sheet in each step (choose, recording, write, check, leave, saved), the same | As H3 | M |
| H5 | 14-1 | Coach | Keyboard open (window 640 to 340 high) while writing in both sheets | The field and the main button do not cover each other; the field is in sight | M |

## I. Keyboard and screen reader (12.14)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| I1 | 14-2 | Coach | Record by keyboard only: open, record, pause, stop, check, save, close | All reachable, focus seen, focus stays in the sheet, returns to Record | M |
| I2 | 14-2 | Coach | Review by keyboard only: open, write, prepare, tick, save, done | As I1; focus returns to where the review was opened or to a sensible place | M |
| I3 | 14-3 | Coach | Every control of both sheets, each step | Has a name and a role; on and off, chosen and not chosen are told | M |
| I4 | 14-3 | Coach | Start, pause, go on, stop | "Recording", "Paused" are in a live region; the time is not read out every second | M |
| I5 | 14-3 | Coach | Failures of A6, B2, D8, and what is missing at Save | Read out (status or alert), or the focus goes there | M |
| I6 | 14-2 | Coach | Each step change of both sheets | The focus is not lost to the page behind | M |
| I7 | 14-5 | Coach | TalkBack and VoiceOver on a phone | As I3 to I5 | P |

## J. Motion and contrast (12.14)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| J1 | 14-4 | Coach | Reduced motion: Record's ring, bars and dot while recording, waiting pages | All stand still; the state is still seen in words | M |
| J2 | 12.14 | Coach | Words of bar and both sheets in every theme, light and dark | 4.5 to 1, large words and signs 3 to 1; where the prototype itself has less, it is noted, not failed | M |

## K. Speed, avatars, V6.5 (12.15)

| ID | Ref | Persona | Steps | Expected | By |
|---|---|---|---|---|---|
| K1 | rule 7 | Coach, parent, visitor | `scripts/check-first-load.mjs` on the built app | Within 450, 450 and 600 KB | M |
| K2 | rule 7 | Coach | The first opening of Home, beside `main` on the same machine | Not more than a fifth slower; sheets load only when opened | M |
| K3 | 15-2 | Coach | Avatar and character files and their code, against `main` | The same | M |
| K4 | 15-1 | Coach, parent | V6.5's journeys: `test:v6` without the V6.6 specs | Pass as on `main` | M |
| K5 | 15-1 | Build | `check`, `check:v6`, `check:docs` on the finished commit | Pass | M |
