# P485: acceptance of the Voice lab, 30 Dec 2026

On `feat/voice-lab` d4045d139. No product code and no test was changed. Robot-tested only; phone, Safari, screen reader by ear, real cloud services, hosted page: **NOT RUN**.

**Runs, once each:** browser 198 of 198; `tests/voice-lab` with `v66-ai-services` 722 of 722; `db-race.sh` on a real PostgreSQL 6 of 6. Rows were judged by reading the tests (three helpers); the faults marked "seen" I made happen myself.
**101 rows: 81 PASS, 4 FAIL, 16 where the test proves less than the row says.** No row is wholly NOT RUN.

## FAIL
| Row | What happens | Where |
|---|---|---|
| **VL-E-07, BLOCKING (privacy), seen** | A listed name joined to another word goes to the AI unhidden. List Mira, Kabir, Zoya: “TeamMira danced”, “MiraKabir danced well”, the class “TeamMira” and the skill “MiraKabir roll” were in the question as typed. Joined names are looked for in the prompt only. No test has this case | `_shared/voice-lab/check.ts:17`, `voice-lab/prompt.ts` JOINS. The words go through `_shared/review/`, which the live app shares: whether it does the same was not checked |
| **VL-D-05, seen** | Two misheard names side by side are not marked: “today Meera Kabeer ran fast”, written so by both engines, gives “sure” for both. With “and” between them both are marked. Repair before the founder trusts tab d; not counted as blocking, since no line goes to a wrong child | `doubt/doubts.ts` nearNames |
| **VL-B-10, seen** | Shruti (the real model) is downloaded, the page is opened, the net goes, only then tab b is opened: “Not on this phone. The engine did not start here. Reload the page”, and a reload without net loses the page. With tab b opened before, two runs without net worked. The test uses a stand-in, not a real engine. By reading only: the second offline run of the Hindi engine fails too and blames the memory | `hear/phone.ts` status, `hear/indic.ts` run |
| **VL-G-10**, read | “One file and one line” is true for another model at Cloudflare, Groq or Sarvam, not for a new company: that also needs the contract, `counted.ts`, `deps.ts`, `ui.ts` and a database change. The test only copies a Cloudflare listener | `contract.ts:7`, `counted.ts:10` |

## The test proves less than the row says (the code looks right)
| Row | Test | Not proved |
|---|---|---|
| VL-B-01 | hear.spec “state with its reason…” | the cost on the card |
| VL-B-02 | hear.spec “words while I talk” | with the real recorder; nobody presses “Start talking” on the joined page |
| VL-B-11 | hear.spec “downloads once…”, hear-model | “Stop download” in the middle, then on again |
| VL-C-09 | review.spec “nothing to review yet” | that it leads on; the page only names the tabs, without a button |
| VL-D-01 | doubt.spec “VL-D-01, 02” | the underline itself |
| VL-E-16 | feedback-run “with nothing to send” | the sentence on the page, the count |
| VL-F-05 | results.spec “Delete all” | line 66: a `//` comment swallows the last checks of that line; they never run |
| VL-G-03 | page.spec “what is left today” | no run is made; by eye the number does change |
| VL-G-06 | server-transcribe “sarvam-saaras” | the “recorded” answer was written by hand |
| VL-G-09 | v66-ai-services, server-services | byte for byte; `p469/live-bytes.sh` does that, NOT RUN here |
| VL-H-04 | page.spec “session ends in the middle” | during a run; the recording and its sound afterwards |
| VL-H-06 | server-feedback “the database hears only…” | with the real feedback code, a stand-in is used |
| VL-H-09 | vercel-headers, access.spec | the header on a preview of this commit |
| VL-I-02 | page.spec and others “with the keyboard” | Keep and Take in tab d, the prompt editor. By my own keyboard-only walk: record, run, keep, feedback, “See what was sent”, rating all reached, focus kept |
| VL-I-04, I-05 | several; feedback.spec | chosen buttons (speed, letters, Good/OK/Bad) differ by fill only, no tick |

## Used by hand: 320, 360, 390, 430, 1280, and keyboard only
Nothing cut off except the picker “Transcript in use” at 320 and 360, whose full text stands below it. Recording while it runs, tabs a, c, e at 390, the one-listener banner and the Hindi engine's texts: readable, right. Not blocking:
1. **Tab d changes from run to run.** After “Run all” with three engines, “Checked by” takes whichever finished last. The same three texts gave once “Nothing is marked”, once “1 place to look at”. A third engine that heard it differently is not mentioned. Compare with all, or say that another one differs.
2. Tab b: on a phone seven engine cards stand before the first control. “Its own sureness is not trusted” is not plain English; “Check again” does not say what is checked.
3. “Take for my choice” in tab e takes the AI only; “Save as my choice” stays off, with the reason, until recorder and transcript are chosen. “Into my choice” in Results takes all three. “Second listener” stays “None”.
4. The browser tests of the lab run in no GitHub check: these rows can break unseen.

**Phone script:** `docs/product/voice-lab/PHONE_SCRIPT.md`, 16 steps, walked in Chromium at 390 with stand-in services.
