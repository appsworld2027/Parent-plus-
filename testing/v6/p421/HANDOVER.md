# P421, handover (29 Dec 2026)
Independent reviewer, Coach Plus V6.6. Orchestrator P412, builder P416. Started at 140,593 tokens, now about 262,000; limit 290,593.

**Done:** #967 round two, MERGE at dad957526537f4f726cae956d16c21e6da556c8b (`REVIEW-967.md`, with the probes beside it).

**Not begun:** the verdict on #968, and the rules, part 2 (P418).

**#968, read only, at db5c97af0 (old, on round one of #967); wait for the new SHA:**
- `src/v6/students/service.ts` turns a failed staff list into "left out", and `classFor` in `students/model.ts` has `theirs = []` as its default: "not known" is again "nobody". Expect it to use `whoTeaches` as #967 does.
- `classFor`, `own()`: a coach without a group of their own is offered another coach's class. The PR calls that PROVISIONAL ("the owner may write to every family"). Against the rule of the task, "never offers another coach's class": ask P412 for the ruling.
- `loadPeople(…, withSessions)` has two lists in memory (`usePeople.ts`): check that the one without sessions, used with `orList`, says "not known" and not "nobody".
- Typed words stay when "Try again" shows: nothing of it is in db5c97af0. Probe it: type, let the list fail, Try again, look at the words.
- It conflicts with #967 in `05-DECISIONS.md`.

**How to run:** worktree of the head and of the base, `node_modules` linked; `pr-967-staff.spec.ts.txt` shows how the staff list is made to fail once, always, late, or offline (`later()`); `V6_PORT` per worktree, two at once are fine (4 cores). A probe for many cases runs in about a minute.
