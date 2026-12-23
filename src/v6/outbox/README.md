# V6 outbox: work done without a connection

Lane W7 offline (P285). Fixes QA-DEF-13303. V6's sentence "Changes are saved on this phone and sync later" (V6-R-33) is shown only while something here really waits; offline with nothing waiting says only "You're offline".

**Flow:** tap Done → kept on the phone → sent now, or when the connection returns, the app opens, it comes to the front, or 5, 15, 30, then every 60 seconds after a try without an answer → removed once the server has it.

| Use | For |
|---|---|
| `keepAttendance({ owner, academy, session, want, reason? })` | `'saved'`, or `'kept'` (goes by itself later). Throws the server's refusal; nothing is kept then |
| `queuedAttendance(owner, academy, session)` | The marks on this phone that the server does not have, `waiting` or `refused`; else null |
| `useKeptAttendance(session)` | Changes when that class was kept, sent or refused: read again |
| `useOutbox()` | How many wait, whether the last try got no answer, what was refused |

## Rules

1. **Nothing that reaches a parent is ever put here**: no message, cancellation, move or payment. Those need the coach's tap while online.
2. **The server decides.** A refusal is not tried again. The coach sees "Attendance was not saved", why, and a button to that class; their marks are still there. Marks saved by somebody else are never written over.
3. **Once.** An item has one place in the queue; a newer version of the same class replaces it. After a refusal the marks are read back: if they are ours, the earlier answer was only lost. One tab sends at a time.
4. **One coach.** Items carry the coach's id and are sent only while that coach is signed in.

## Decisions (23 Dec 2026)

| Decision | Why |
|---|---|
| Signing out asks first when something waits or a register is half marked, then removes all of it (`signOut.ts`) | SO-01: nothing stays on the device. The question is the one Settings already asks for drafts |
| A session the service ended keeps attendance for the same coach for 7 days | The existing rule for unsent drafts (S-46). It holds ids and marks, no names; only the reason of a correction is the coach's own text |
| It is stored where the sign-in is stored: on the web per tab in production, shared where the preview shares it; on a phone in the secure store | It then never outlives the sign-in. **Limit:** on the production website, closing the tab ends the sign-in and removes what waits; the browser asks before closing |
| A class nobody has marked can be marked without a connection | The server checks the revision when the marks arrive |

Tests: `tests/v6-outbox*.test.ts`, `tests/component/V6OutboxNotice.test.tsx`, `testing/v6/offline.spec.ts` (also with `V6_SHARED_SIGN_IN=1` against a build with `EXPO_PUBLIC_WEB_PERSIST_SESSION=on`).
Next: new students, plans and drafts (QA-DEF-13304).
