# P357: #945 `v6.6/join-next` ac0d49b28 and `v6.6/tabs` ec5369651 (28 Dec 2026)

| Commit | Verdict |
|---|---|
| #945 ac0d49b28, for record, capture (6ec7ba8d2), check, share, phone store, the smaller first download | **MERGE** on a green `ready-to-merge` of this commit (still running) |
| `v6.6/tabs` ec5369651 | **MERGE** |

## #945 ac0d49b28, the difference to what was read before
- **Capture 6ec7ba8d2:** no word of the three steps breaks any more (my LOW at 320); a video and a sound never play together; narrower words on a phone under 350; room for the phone's own bar; Record stays in the middle when very large words fold the bar (0 points off at 320, 390 and 430, normal and double, also back and forth). `soFar()` in the recorder is not used yet.
- **Deleting a recording** takes the sound on this phone first, so a refusal leaves everything as it was; with a shared picture the server is asked first. Right, by reading.
- **Signing out** now also counts a recording that was refused and told: right.
- `phone-store.spec.ts:86` asks that Home stands within 2 seconds, also with a store that never answers: the right question.
- Run here: 119 browser tests, all pass (record-bar, -ways, -video, phone-store, menu, parts, and one of my own). It does not hold #943 6387ed82d ("Not saved yet" and the shape of an AI answer): next train.

## `v6.6/tabs` ec5369651 (QA-DEF-15164)
- **Tabs that share a sign-in:** recording or checking a video in one tab, sign out in the other: the camera is off and the video gone (2 of 2). Component tests of the sign-in: 50 of 50.
- **A sign-in for each tab, as in production:** the other tab goes on; what it records afterwards is kept as a draft on the phone (my own test, 3 of 3; the builder's 6 of 6).
- Somebody else signed in meanwhile: this tab lets go and opens again, and does not sign the other person out. A failed look changes nothing. By reading.
- **LOW, by reading:** "left" is sent before the first tab has emptied the phone's store. If the second tab looks faster than that, its next sounds are refused until the coach comes back to it. Not seen in 3 tries. Send the message after `removeUnsentWork` has ended.
- **For P314 to know:** with a sign-in for each tab, "Sign out" leaves the coach signed in in the other tab. That was so before; on a shared computer it may surprise.

## NOT RUN
Safari, a real phone, two windows side by side.
