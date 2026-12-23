# V6 outbox: work done without a connection

Lane W7 offline (P285). Fixes QA-DEF-13303. V6's sentence "Changes are saved on this phone and sync later" (V6-R-33) is shown only while something here really waits; offline with nothing waiting says only "You're offline".

**Where it lives:** with the sign-in. On the preview and on a phone it outlives the page, and V6's sentence is used. On the production website sign-in is per tab, so closing the page loses what waits: there the app says "Keep this page open" and never "kept on this phone", and the browser asks before closing.

**Flow:** tap Done → kept on the phone → sent now, or when the connection returns, the app opens, it comes to the front, or 5, 15, 30, then every 60 seconds after a try without an answer → removed once the server has it.

| Use | For |
|---|---|
| `keepAttendance({ owner, academy, session, want, reason?, note })` | `'saved'`, or `'kept'` (goes by itself later). Throws the server's refusal; nothing is kept then |
| `queuedAttendance(owner, academy, session)` | The marks on this phone that the server does not have, `waiting` or `refused`; else null |
| `seenAttendance`, `dropAttendance` | The coach has that class open, so the refusal is told; nothing differs any more, or the class is gone |
| `KEPT()` | The line to show after `'kept'` |
| `useKeptAttendance(session)` | Changes when that class was kept, sent or refused: read again |
| `useOutbox()` | How many wait, whether the last try got no answer, what was refused |

## Rules

1. **Nothing that reaches a parent is ever put here**: no message, cancellation, move or payment. Those need the coach's tap while online.
2. **The server decides.** A refusal is not tried again. The coach sees "Attendance was not saved", why, and a button to that class, never to another one; there the children whose saved mark differs are named, and their own marks are still there. It counts as told only when that class has opened. Marks saved by somebody else are never written over.
3. **Once.** An item has one place in the queue; a newer version of the same class replaces it. After a refusal the marks are read back: if they are ours, the earlier answer was only lost. Then, and for every correction, only real changes are sent, because the database refuses a correction that changes nothing and changes no saved mark without a reason (`tests/v6-outbox-attendance-database.test.ts` runs the real functions). One tab sends at a time.
4. **One coach.** Items carry the coach's id and are sent only while that coach is signed in.

## Decisions (23 Dec 2026)

| Decision | Why |
|---|---|
| Signing out asks first when something waits or a register is half marked, then removes all of this coach's own (`signOut.ts`). What another coach left waiting on a shared phone stays theirs, and nobody else is asked about it | SO-01 and S-46. The question is the one Settings already asks for drafts |
| A session the service ended keeps attendance for the same coach for 7 days | The existing rule for unsent drafts (S-46). It holds ids and marks, no names; only the reason of a correction is the coach's own text |
| A change to marks that had already arrived without the coach hearing carries the reason "Changed on the phone before it was saved" | The coach saw nothing saved, so there was nothing to give a reason for; the history still says what happened |
| Half-marked taps never go over a mark saved since | Another coach's correction is newer |
| A class nobody has marked can be marked without a connection | The server checks the revision when the marks arrive |

Tests: `tests/v6-outbox*.test.ts`, `tests/component/V6OutboxNotice.test.tsx`, `testing/v6/offline.spec.ts` (also with `V6_SHARED_SIGN_IN=1` against a build with `EXPO_PUBLIC_WEB_PERSIST_SESSION=on`).
Next: new students, plans and drafts (QA-DEF-13304).
