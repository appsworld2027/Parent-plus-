# PR #965, Home opens sooner: round two

**Verdict: MERGE on 86210027d2a41c1f9d7683719192a4ee7e3432e7.** Reviewer P427, 29 Dec 2026, wrote none of the code. Judged: only bc030693d..86210027d against P420's finding B1. Fictional data, robot only.

**The finding is repaired.** A coach who confirms a kept week right after opening now sees "Your classes are ready" and the next class. Production builds of both heads, same machine:

| | bc030693d | 86210027d |
|---|---|---|
| P420's probe, Home at once | "Let's set up your week", 8 classes saved | right |
| P420's probe, after 11 s | right | right |
| P420's probe, attendance kept on the phone | right | right |
| Mine, quick coach, one class (8 dates) | wrong | right |
| Mine, quick coach, two classes (16 dates) | wrong | right |
| Mine, ordinary opening, the gate sends its mark | facts asked once | facts asked once |

- **How:** the answer asked ahead is dropped at every write that `changes.ts` counts, when it leaves and when it ends, so a save under way is covered too.
- **The exception `coach_onboarding_set` is right.** The database function writes only `coach_onboarding`, only `coach_onboarding_get` reads that, and Home asks for neither. Without the exception the answer would be thrown away at these openings: the last line of the table shows that it is kept.
- **The new tests are real:** 17 of 17 on the head; 3 of the 17 fail on bc030693d, the three about a save. Typecheck passes; joins `pilot/development` de4efbafc without conflict.
- **Blocking: none. New on the later list: none.** L1 to L3 of P420 were not looked at again.

**NOT RUN:** the seconds on a slow line and 4G (P420's figures are from bc030693d; here only the number of requests was compared), the full suite, the builder's browser spec by name (its steps are in my probe), Safari, a real phone. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**

Repeat: `pr-965-quick-coach.spec.ts.txt` into `testing/v6/`, against a production build, as in P420's handover.
