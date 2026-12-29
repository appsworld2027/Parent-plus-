# V6 outbox: work done without a connection

Lane W7 offline (P285). Fixes QA-DEF-13303 and QA-DEF-13304. V6's sentence "Changes are saved on this phone and sync later" (V6-R-33) is shown only while something here really waits; offline with nothing waiting says only "You're offline". "Offline" is said only when the phone itself says it is; when the server does not answer an online coach, the line says "Not saved yet … tried again by itself" (QA-DEF-13506).

**Where it lives:** in the browser's local storage, everywhere (10-V6.6-CHANGES 4.7, row "Offline at Save"; QA-DEF-15068, 29 Dec 2026, P382). It outlives a closed page, a dropped tab and a restart of the phone, also where the sign-in does not (production, where sign-in is per tab). It is sent when the same coach has signed in again. Until then nobody sees it. What the version before kept in one tab's own storage is read along and moved with the first write (`joinStores`). Words only: a sound never. A phone that is full or refuses says so on the screen, whose words stay; nothing is then called kept.

**Flow:** tap Done → kept on the phone → sent now, or when the connection returns, the app opens, it comes to the front, or 5, 15, 30, then every 60 seconds after a try without an answer → removed once the server has it.

| Use | For |
|---|---|
| `keepAttendance(…)`, `keepStudents(…)`, `keepPlan(…)` | `'saved'`, or `'kept'` (goes by itself later). Throws the server's refusal; nothing is kept then |
| `holdPlan(…)`, then `replacePlan(held, …)` | A Save that must first read something (which lesson fits now, QA-DEF-15088): the words are on the phone at once, not yet sent, and what was read takes their place. Closed in between, they go as they are when the app opens. `'gone'`: they were sent, replaced or taken away by signing out meanwhile, and nothing is put |
| `queuedAttendance(…)`, `queuedPlan(…)` | What this phone has and the server does not, `waiting` or `refused`; else null |
| `refusedStudents(owner, academy)` | Names refused later, handed back to the box in Add students; they leave the phone here |
| `seenAttendance`, `dropAttendance`, `dropPlan` | The coach has that class open, so the refusal is told; nothing differs any more, or the class is gone |
| `keepCapture(…)`, `queuedCaptures(…)`, `resendCapture(…)`, `dropCapture(…)` | One recording of Record anything (V6.6): the words only, never a picture, a sound, an address or what was said in a video. Refused later, the words stay and One recording asks what to do |
| `KEPT()` | The line to show after `'kept'` |
| `useKept(kind, key?)` | Changes when that was kept, sent or refused: read again |
| `useOutbox()` | How many wait, whether the last try got no answer, what was refused |

Kept: attendance, new students, the coach's own plan for a class. Feedback being written is kept too, but by `src/v6/students/formStore.ts` and **never sent from the phone by itself**. Everything else (course style, ideas, fees, cancel, broadcast, messages) needs a tap while online and says when it did not save.

**Before the app is open:** "Let's reconnect" (`src/v6/extra/Reconnect.tsx`) shows the same line while something waits and sends it too; the page opens by itself when the server answers (`src/auth/comesBack.ts`, QA-DEF-13584).

## Rules

1. **Nothing that reaches a parent is ever put here**: no message, cancellation, move or payment. Those need the coach's tap while online, and on those screens the offline line says "Nothing goes to parents until you are online and tap again."
2. **The server decides.** A refusal is not tried again. The coach sees "Attendance was not saved", why, and a button to that class, never to another one; there the children whose saved mark differs are named, and their own marks are still there. It counts as told only when that class has opened. Marks or a plan saved by somebody else or on another phone are never written over. Names refused because this person may not add students (42501) are removed from the phone at once.
3. **Once.** An item has one place in the queue; a newer version of the same class replaces it. After a refusal the marks are read back: if they are ours, the earlier answer was only lost. Then, and for every correction, only real changes are sent, because the database refuses a correction that changes nothing and changes no saved mark without a reason (`tests/v6-outbox-attendance-database.test.ts` runs the real functions). One tab sends at a time; a tab that sleeps holds the others up for at most 20 seconds, then the work counts as kept and is tried again.
4. **One coach.** Items carry the coach's id and are sent only while that coach is signed in. A page opened with nobody signed in, or by another coach, removes nothing that is not over its seven days.

## Decisions (23 Dec 2026)

| Decision | Why |
|---|---|
| Signing out asks first when something waits or a register is half marked, then removes all of this coach's own (`signOut.ts`). What another coach left waiting on a shared phone stays theirs, and nobody else is asked about it | SO-01 and S-46. The question is the one Settings already asks for drafts |
| A session the service ended, or an app opened with no sign-in stored, keeps everything here locked to its coach until seven days after they were last here; feedback being written goes (29 Dec 2026, P382; replaces 23 Dec: only attendance stayed) | The founder approved it for unsent drafts: SS-05, SS-06 (5 Dec 2026) and S-46. In production every newly opened page has no sign-in, so the old rule deleted a waiting review without a word. SO-01 speaks of the coach's own Sign out, which still removes everything of theirs, after asking |
| An old sign-in that cannot be renewed without a connection is not a sign-out: everything stays | After an hour offline the sign-in library first says "nobody" while the sign-in is still stored (P267's review of #780) |
| A change to marks that had already arrived without the coach hearing carries the reason "Changed on the phone before it was saved" | The coach saw nothing saved, so there was nothing to give a reason for; the history still says what happened |
| Half-marked taps never go over a mark saved since | Another coach's correction is newer |
| Feedback being written is on the phone now, not in memory only | Decided by the orchestrator, 23 Dec 2026 (QA-DEF-13304): a reload lost it. For one coach, each academy apart (P358); no sound; since QA-DEF-15048 (V6.6) also the words heard under Voice, which are nowhere else; removed when sent and at sign-out |
| A child who arrived once is never written again by a later try | They may have been renamed or given a parent since |
| A class nobody has marked can be marked without a connection | The server checks the revision when the marks arrive |

## Reading without a connection (QA-DEF-13390)

`src/v6/shell/seen.ts` keeps the last answer of what a screen reads, in memory only, for the signed-in coach. Without a connection the screen shows it under the offline line ("No answer right now" when the phone does not say it is offline); when the connection returns it reads again. A refusal or fault of the server is still said, never hidden. Signing out or another coach empties it, with the lists of Students, Classes and plans. Only for showing: no save, message or payment uses it, a payment without an answer is still read from the phone itself, and after a change the old answer is dropped (`seen.drop`). With a connection too, Home, Feedback and the memory show it at once when they open again and renew it behind that (`seen.peek`); "Approve and send all" on such a Home waits for the answer of now. What the coach changes on this phone is never followed by the old Home: saved marks and End class are put into it (`src/v6/today/marked.ts`, `over` in useToday.ts), and any other change that Home may show makes it read first (`src/v6/today/changes.ts` hears every write of the app; a function it does not know counts as a change). Students, Classes and lesson plans keep their own last answer and say through the same memory when it is from before (`seen.missed`). A fee change the database answered empties everything read about fees (`src/fees/changed.ts`). Whoever marks something here also uses `useReturned()`, or old content would stand there without a word: `tests/v6-seen-readers.test.ts` fails for a new reader that forgets it. When the coach says something about a class’s ages or kit, remembered rows are `unread` until they are read again, so no lesson is chosen from the older answer (`answered` in `src/v6/classes/teachFacts.ts`). Tests: `tests/v6-seen.test.ts`, `tests/v6-fees-seen.test.ts`, `testing/v6/seen-offline.spec.ts`, `testing/v6/walk-back.spec.ts`, `testing/v6/walk-changed.spec.ts`, `tests/v6-today-changes.test.ts`.

Tests: `tests/v6-outbox*.test.ts` (closing at every step, each kind, two coaches, two tabs, a full phone: `v6-outbox-survives.test.ts`), `tests/component/V6OutboxNotice.test.tsx`, `tests/v6-feedback-forms.test.ts`, `testing/v6/offline-work.spec.ts`, `testing/v6/offline.spec.ts` (also with the sign-in shared over tabs: `V6_SHARED_SIGN_IN=1 npm run test:v6 -- offline`; GitHub runs it in `app-builds`).
