# P357 (independent reviewer): #941, `v6.6/picture-coach`, 3134d22ae

**Verdict: CHANGES NEEDED** for M1, M2 and M3. No way was found for a picture to reach a wrong parent, to leave the phone before the tap, or to be shared by an Admin or an invited coach. Tried on dc91ceb50; `src/v6/picture`, `src/parent` and `PictureCard.tsx` are the same in 3134d22ae.

**How:** no screen passes `share={sharePart}` yet, so a private copy joined it with check-step c06c73966 and capture 2bf8eb20b and gave it that line. 47 browser cases with a pretend server, most of them read, not asserted; the builder's 45 tests; the withdrawal repair and the card, 13 of 13 on dc91ceb50. The SQL was only read (P344's).

## What held
- **Audience:** another child, two, none, "Others", "A student": the switch goes off by itself. Agreements unknown or failing: no switch. An agreement withdrawn after loading is refused before the upload. Whole class: any child's name stops it.
- **Leaving the phone:** nothing before the tap; then prepare, one upload, share. A 3000 by 2000 photo with place and phone in it left as 720 by 1080 with neither.
- **Caption:** other children's names are stopped or asked about, also spaced and in Hindi letters; "Kabu" for Kabir is not caught. A name typed in the instant of Save sent nothing.
- **Trying again** after a lost, 500 or 409 answer at each step uses the same ids and words; a double tap sends once.
- **What stays:** no picture in IndexedDB, localStorage or sessionStorage; memory empty after Done, Discard and sign-out when nothing was being sent.
- **Look:** box and card beside V6.6 in four subjects at 390, by eye the same; 320, 430 and doubled text, nothing outside.
- **The parent's side:** M1 and LOW 1 to 4 of #938 are repaired in this branch. #938 itself at ab337dadb changes one tolerance of a test: **still MERGE**.

## Findings
**HIGH here:** none. In check-step c06c73966 the button said "Save" and "Nothing goes to parents." while Save sends the picture; repaired in `v6.6/check-step-2` c6e767b31 (read, not run). **`share={sharePart}` may only be switched on together with that commit.**

**MEDIUM**
1. **The switch goes off without a word when the connection goes.** `sharePart.tsx:43-48,56`: offline the agreements are read again, fail, count as unknown, the box disappears and the share is cleared. Back online it stays off, so the coach saves and believes it was shared. In the middle of Save the picture is still sent, but nothing under "Saved" says so, and it stays in memory after Done. Repair: do not read while offline and keep the last answer for the same class; the check step keeps the share it saved with (`done`) and gives that to `Line` (P350).
2. **Sign-out while a picture is being sent leaves it in memory**, and the next step is still asked. `inMemory.ts:18`, no hook at sign-out. Section 5: gone at sign-out. Repair: drop everything through `seen.onForget`, as `capture/unfinished.ts` does, and stop between the steps when the job is gone.
3. **A lost answer at the last step is told as "Picture not shared".** `service.ts:29`. The parent may have it. `src/shared/noAnswer.ts` (QA-DEF-14603): neither may be said. Repair: for `share_moment_picture` say that it is not known and offer Try again; call `sharesChanged()`.

**LOW**
1. While the recording waits on the phone, "Not saved yet" and "Your recording is saved" stand together: hint `access` needs its own sentence.
2. `SharedScreen.tsx`: opened by route as Admin or invited coach it says that the parent does not see the picture any more.
3. After a failed take-back and "Leave it" the old message is still there next time.
4. A child who is not on the list gives "What 's parent sees" and "Sent to all": decide by `share.student_id`.
5. The suggested caption can be an unkind or private first sentence ("A classmate hit Aarav.", "His mother has not paid the fee."). The prototype does so too; 4.6 says "from a good note". Better empty without a good point.

## NOT RUN
"Pictures you shared" on Feedback (not mounted yet), the hosted database and storage, Safari, an iPhone, several devices, more than 30 pictures in a class.
