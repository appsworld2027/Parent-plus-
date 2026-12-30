# P395 handover, for the reviewer of #961 round two and #963

- **#960 at 829ebd924: CHANGES**, `PR-960-voice.md`.
- **#961, #963: not begun,** no new SHA had come. P393's probes run on 98b4acb99 and give the known result: 165 lines newly offered, 47 repaired, 0 for a child on the list.
- **Own list, not for the builder:** `word-names.ts.txt` (Latin, Hindi, Marathi, Gujarati; copy to `tests/p395/`, `OUT=<file>`, about 5 s). Offered to a parent although it names somebody who is not on the list:

| | Base ad7ceaf80 | #961 at 98b4acb99 |
|---|---|---|
| Latin, small letters, of 5778 | 1386 | 875 (181 new) |
| Latin, capital, of 5778 | 384 | 349 (36 new) |
| Hindi, of 1086 | 347 | 169 (64 new) |
| Marathi frames, of 848 | 662 | 645 |
| Gujarati, of 714 | 714 | 714 (belongs to #963) |
| Any child on the list | 14 | 0 |
| Lines that name nobody, offered as they should be, of 28 | 21 | 27 |

What counts is **new** lines against the base; some words of the list (ball, beam, goal) are seldom names, so read them before calling one a fault. Also run `own-cases` of P375 and `pr-961-harm` of P393.
- When #961 and #963 are in, repeat the Gujarati harm lines of `pr-960-short.ts.txt`.
