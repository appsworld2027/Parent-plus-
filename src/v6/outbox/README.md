# V6 outbox: work done without a connection

Lane W7 offline (P285). Fixes QA-DEF-13303 and QA-DEF-13304. V6's sentence "Changes are saved on this phone and sync later" (V6-R-33) is shown only while something here really waits; offline with nothing waiting says only "You're offline".

**Flow:** tap Done → kept on the phone → sent now, or when the connection returns, the app opens, it comes to the front, or 5, 15, 30, then every 60 seconds after a try without an answer → removed once the server has it.

| Use | For |
|---|---|
| `keepAttendance(…)`, `keepStudents(…)`, `keepPlan(…)` | `'saved'`, or `'kept'` (goes by itself later). Throws the server's refusal; nothing is kept then |
| `queuedAttendance(…)`, `queuedPlan(…)` | What this phone has and the server does not, `waiting` or `refused`; else null |
| `refusedStudents(owner, academy)` | Names refused later, handed back to the box in Add students; they leave the phone here |
| `useKept(kind, key?)` | Changes when that was kept, sent or refused: read again |
| `useOutbox()` | How many wait, whether the last try got no answer, what was refused |

Kept: attendance, new students, the coach's own plan for a class. Feedback being written is kept too, but by `src/v6/students/formStore.ts` and **never sent from the phone by itself**. Everything else (course style, ideas, fees, cancel, broadcast, messages) needs a tap while online and says when it did not save.

## Rules

1. **Nothing that reaches a parent is ever put here**: no message, cancellation, move or payment. Those need the coach's tap while online, and on those screens the offline line says "Nothing goes to parents until you are online and tap again."
2. **The server decides.** A refusal is not tried again. The coach sees "Attendance was not saved", why, and a button to that class; their marks are still there. Marks or a plan saved by somebody else or on another phone are never written over. Names refused because this person may not add students (42501) are removed from the phone at once.
3. **Once.** An item has one place in the queue; a newer version of the same class replaces it. After a refusal the marks are read back: if they are ours, the earlier answer was only lost. One tab sends at a time.
4. **One coach.** Items carry the coach's id and are sent only while that coach is signed in.

## Decisions (23 Dec 2026)

| Decision | Why |
|---|---|
| Signing out asks first when something waits or a register is half marked, then removes all of it (`signOut.ts`) | SO-01: nothing stays on the device. The question is the one Settings already asks for drafts |
| A session the service ended, or an app opened with nobody signed in, keeps attendance for the same coach for 7 days and removes names, plans and feedback being written | Attendance is ids and marks (S-46); only the reason of a correction is the coach's own text. The rest can hold a child's name (SO-01) |
| Those waiting marks go too when another coach signs out on the same phone meanwhile | Signing out empties the whole store, whoever left something there: a shared phone keeps nothing (P267's review of #771) |
| Feedback being written is on the phone now, not in memory only | Decided by the orchestrator, 23 Dec 2026 (QA-DEF-13304): a reload lost it. For one coach in one academy; no voice note and no transcript; removed when sent |
| A child who arrived once is never written again by a later try | They may have been renamed or given a parent since |
| It is stored where the sign-in is stored: on the web per tab in production, shared where the preview shares it; on a phone in the secure store | It then never outlives the sign-in. **Limit:** on the production website, closing the tab ends the sign-in and removes what waits; the browser asks before closing |
| A class nobody has marked can be marked without a connection | The server checks the revision when the marks arrive |

Tests: `tests/v6-outbox*.test.ts`, `tests/component/V6OutboxNotice.test.tsx`, `tests/v6-feedback-forms.test.ts`, `testing/v6/offline-work.spec.ts`, `testing/v6/offline.spec.ts` (also with `V6_SHARED_SIGN_IN=1` against a build with `EXPO_PUBLIC_WEB_PERSIST_SESSION=on`).
