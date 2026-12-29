# `v6.6/last-ai` 758ad5055 (P359, pull request #948): MERGE, with one MEDIUM to repair before `main`

P358, 28 Dec 2026. The joining only. P354's, P356's and P364's pieces are in it at the commits I passed (7d7c91bd8, dd134cda5, 62a64cbfb). capture, console and walk-check are P357's to judge.

**P359's repair de3f64368: right.** With `sure`, `useMemory` never begins with what was read before; `useReview.ts` and `useAround.ts` both ask that way, so a review made on another phone is known before Save. `client.ts` joined rightly: P354's listener and P365's client without the old lock are both there.

**MEDIUM, made by the joining (walk-check with walk-screens): Record loses the class after a change when the connection goes.** `src/v6/record/check/useAround.ts:36`.
- Reproduce, during a class: Students, add a student, lose the connection before Home was opened again, Record, "Write it instead". It says "Your class can't be read without a connection": no Class, no student, no activity.
- On 60cbe7138, one join earlier, the same steps show the class. The cause: a change marks Home's memory as out of date, and `seen.peek` then gives nothing, also without a connection. The class review reads it with `seen.read` and is right by its code.
- Nothing is lost, wrong or shown to the wrong person: the words go to Recordings, without class or child.
- Repair, one word group: `seen.peek<TodayRows>(todayKey(academy, timezone), { outdated: missing })`. Tried here, not pushed: the class is there, typecheck clean, check-step 36 of 36. Please add the case as a test: `probes/record-after-change.spec-part.txt`.

**Ran on 758ad5055:** typecheck clean; browser 104 of 104 (check-step, walk-*, class review flow and saved). GitHub: every check of this commit is green, touched-screens skipped. **NOT RUN:** a real phone, Safari, the hosted database, a real AI.
