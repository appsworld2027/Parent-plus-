# P344 on #928 `v6.6/ai` at d24e50f3710b2c0945b5e1c19dfcfe3e2380d47a: CHANGES NEEDED

28 Dec 2026. No AI service was called. Everything is off by default. The 266 tests of the lane pass here. How to repeat: `attacks-928.txt`.

| Severity | Where | Finding |
|---|---|---|
| **HIGH** | `_shared/review/contract.ts` SortRequest, MomentRequest; `sort.ts` prepareSort, `moment.ts` prepareMoment | The names to hide come from the phone. 10 section 6.4 asks for the academy's whole list, read on the server. An invited coach's phone lacks children of other classes: 13 of 17 sentences about such a child went out with the name ("zoya cried", "आज ज़ोया आई", "Next time put Zoya in front", "Vihaan jumps higher now") |
| MEDIUM | `_shared/review/names.ts` ownersOf | Listed children still go out: another spelling in small letters ("I told arav to wait", "i helped meera", "aaj kabeer accha khela", "tanisha needs time"), "kabirji", "K.a.b.i.r", Gujarati with an ending (મીરાએ), and all Urdu letters (کبیر) |
| MEDIUM | `_shared/review/safe.ts` NEVER | Pass: "Ten out of ten", "90 pct", "5 stars", "Number one in class", "Most improved child", "Ahead of the other children", "Seems anxious", "learning difficulty", "Has a stammer", "Needs glasses", "Is Muslim", "Her nani came", "mastered" with U+200B inside |
| MEDIUM | missing | `picture-cleanup`, lane C's job of 10 section 6.4, is on no branch. Without it no shared picture is really gone |
| LOW | `sort.ts`, lines of the answer | A line whose own text holds a safety word is not marked and may carry an idea; `moment.ts` checks it |
| LOW | `sort.ts`, `moment.ts` | Names of activities, skills, subject and theme are not looked at for orders before they go out |

Held:
- Nothing is sent, nothing counted, unless the switch is `on`, a key is there and zero retention is `yes` (30 combinations, `review-sort`); also not without sign-in, access, the day's limit, or when one of these checks fails.
- An error answer is a code only, also when the service's error holds a name. No console call in the three functions or their shared files.
- An invented quote, a wrong child, a child who is not in the sentence: dropped. Seven broken answers: no crash.
- 38 spellings of listed names, in Devanagari, Tamil, Bengali and Punjabi letters too: hidden.
- `voice-draft`, `voice-retention`, `week-voice`, `week-read`: not one line changed.

NOT RUN: real services and their models, the measurement of 6.5, anything hosted; the same combinations on `review-words` and `moment-notes` (read, and covered by the lane's own tests).
