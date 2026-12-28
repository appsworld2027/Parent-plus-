# `v6.6/check-step-2` at fa3b3e421 against 6844e7a60: MERGE, two MEDIUM to repair next

P357, 28 Dec 2026. Three commits: QA-DEF-15037, 15038, 15039. Both findings were there before these commits and nothing got worse, so they do not hold the merge. **15039 is not closed until the first one is repaired.**

## Findings

**MEDIUM 1: an idea from the app's fixed rules is still saved as an AI idea on one path.** `src/v6/review/draft.ts:61`, `withHanded`: the ideas the coach added become lines with `source: 'ai_idea'`, whoever gave them.
- See it: review open, "Rehan needs practice with balance.", add the rule's idea, then Record hands over more words. The saved line is `ai_idea`; expected `added`. Shown with a unit test of mine (red).
- Repair: the same choice as in `toSave` (line 107), and a test for it.

**MEDIUM 2: a note begun when nothing was known of the class loses its class for good when it is finished later.** `src/v6/record/check/CheckStep.tsx:29` tells `onClass(null)` as soon as `around` is there, also when it is `unread`; `capture/useCapture.ts:131` keeps that as "no class, and none is looked for".
- See it: neither Classes nor Home could be read, write a note, the connection returns ("Class" appears), Finish later, Continue my draft. "Class" and its activities are gone. Seen in the browser.
- Repair: tell the class only when `around.unread` is not set. The effect must then run again when it is known.

## What I tried to break in `useAround.ts`, and it held
- Saved without a connection, then the connection came back, went and came back: the page Saved stayed, the form never returned, `save_capture` was sent once.
- The connection went and came back twice while writing: the same field, the same words, the child and the class were kept.
- Without a connection the class was there 0.9 seconds after the tap.
- A photo of a child without a connection: "We can't check right now whether Aarav's parent agreed", so not taken for a yes.
- Home's rows are read from memory only, under this academy, and signing out empties them. Reading them cannot disturb Home's own read. The kept answer does not outlive the recording (`key={taken.id}`).
- 15038: the recording's row leads to the shared picture by its id, and only when there is one.

## Ran on fa3b3e421
Typecheck clean; 319 unit tests (`v66-check*`, `v66-review*`); 139 component tests (`V66*`); 58 browser tests (`check-step`, `class-review-check`): all pass. My own: 4 browser cases and 1 unit test (temporary, not kept).
NOT RUN: Safari, a real phone, a real lost line, the hosted database, the real AI service, the full suites. The review's look is P358's.

---

# Second reading, 9d9e328b4: MERGE, no findings

Both MEDIUM are repaired, so QA-DEF-15039 can close.
1. `withHanded` and `toSave` take an idea's source and words from one place, `ideaFrom`: a fixed rule's idea is `added`, the AI service's is `ai_idea`. The new unit test covers both.
2. The draft is told its class only when it is known, and again when it becomes known. The new browser test walks my steps: "Class" is still there after Finish later and Continue my draft.

Ran on 9d9e328b4: typecheck clean; 320 unit tests (`v66-check*`, `v66-review*`), 139 component tests (`V66*`), 31 browser tests (`check-step`), all pass. It joins with tabs-link a299e0f78 without a conflict.
Not repeated by me: seeing the new tests fail on the old code (I had shown both faults on it myself). NOT RUN: Safari, a real phone, the hosted database, the real AI service, the full suites (P350 reports them green).
