# P316: week faults A1 to A10 (P319), 26 Dec 2026

**MERGE into `v6/v65-build`**, for commit `900ec11e9b50528605e084f4569930a1eeddfd38`. **W1 and W2 must be closed before the final joined version.** Read: the difference from 81b3ed15e in `src/v6/week`, `src/voice` and the wording.

| # | Sev. | What | Correction |
|---|---|---|---|
| W1 | S2 | **A week put aside cannot be found.** After "I'll add this later" the app now opens on Today, and the week "waits under Classes". But no screen shows `WaitingWeek`: only its test uses it, on this commit and on `v6/v65-build` 00e34e82. Before, Your week opened by itself. The same happens by itself for a class with holidays on every date | The owner of the Classes screen puts `WaitingWeek` in, with a test on the real screen: fail, later, restart, Classes, "Not finished yet", Your week |
| W2 | S3 | **New: students can be left without a class.** When the first class said has holidays on all its dates and another class is made, the waiting students go nowhere (run: 2 students, "Clay" made, 2 left over). Before, both were put in a class. `write` has a rule for it, but only without `into`, and `confirmWeek` always gives `into` | Do not keep a class that is all holidays as `into`; take the first one that is made |
| W3 | S3, older | **One refused date can end a weekly hour for good.** Run: Beginners on Monday at 4 and at 5; the 5 pm date is refused once at renewal; from then on 4 pm is renewed (12 weeks) and 5 pm never again (stays at 8). The 4 pm date of that week was written just before, so 5 pm looks replaced. Same result before this commit, but the new comment in `topUp.ts` says it cannot happen | Correct it, or correct the comment and enter it in the backlog. An hour that is one week behind is not yet a replaced one; keep the trap named in A1 in a test |
| W4 | S4 | "Beginners Monday 4 pm, Thursday 5 pm at City Club" with a comma gives the second one the name "My class"; with "and" it is Beginners. "at Riya home" keeps the name as the place (only "Riya's home" is left out); older | For the backlog |

What I ran
- `week-fuzz.tsx.txt`: 1,500 made-up weeks, 10,000 confirms, with failed writes, lost answers, failed reads and coaches who go back. The same script on both versions:

| Found | Before | Now |
|---|---|---|
| Class missing, class nobody asked for, week never finished, class still waiting though it is there | 0 | 0 |
| Class missing in the setup record | 548 weeks | **0** |
| Students in another class than the first one said | 32 weeks | **0** |
| A class reported twice for the setup record | 454 | 494 (harmless: `record_class_setup` takes each only once) |

- 22 sentences, old reading beside new: all changes are better, except the comma in W4. Long and repeated texts: 0.3 s at most.
- P319's week tests: 852 unit and 169 component pass. Types and `check:library`: 0 problems.

NOT RUN: `test:v6`; a real microphone (the recorder change is read, and its test passes); the full suites on this commit.
