# P357: capture 5d3a83d63, #943 6f769cc36, and the joined way on `v6.6/join-next` 6fac2f9f4 (28 Dec 2026)

| Commit | Verdict |
|---|---|
| `v6.6/capture` 5d3a83d63 | **MERGE** |
| #943 `v6.6/check-step-2` 6f769cc36 | **MERGE** on a green `ready-to-merge` |
| `v6.6/join-next` 6fac2f9f4 (record, check, share, phone store only) | **CHANGES NEEDED:** one red test, below, and 6f769cc36 has to come in |

**How:** join-next with 6f769cc36 merged on this machine only (four files in conflict, join-next's side taken; in one test helper the "no" of the server put back). 91 browser tests of record and check: 90 pass (one after the helper was put back), one red. Then my own, below.

## Repairs
- Capture M1: only the card slides, a second tap presses nothing (by reading and `record-bar`; tried at eight gaps on the join before). M2: at 320 with 200 percent text Play stands clear and the video plays. A picture put aside goes after 24 hours; one draft for each academy (by reading).
- #943: Saved speaks of the share that was sent; the button says "Save and share the picture" and who gets it.

## The joined way
- **Share and a connection that goes:** the switch and the caption stay; a blink in the middle of sending: Escape closes nothing, one picture goes, Saved says so, nothing is left in memory after Done.
- **The last answer lost:** "We don't know if the picture was shared"; Try again sends the same ids and then says "Picture shared".
- **The session ends while a picture is being sent:** memory empty, no upload and no share afterwards.
- **Saved offline, sound kept:** the words wait in the outbox of this tab, the sound in the phone's store; without the connection nothing is lost and it is sent later (seen without a kept sound). **Sign out then:** asked by name, afterwards both are empty.
- **Two tabs:** the second offers the draft of the first; discarded there, the first still saves its own words once.

## Findings
**MEDIUM, join-next only. `record-ways.spec.ts:22`, 320 wide with 200 percent text, is red.** The half sheet has a line all round since review-ui joined (`parts.tsx`, `borderWidth: 1`), so it is 2 points narrower: "Capture" breaks into "Captur / e" and pushes "Write down my words" under the buttons. Repair: 2 points less between the three steps, or 15 instead of 16 at the sides of the half sheet.

**LOW:** when nobody knows whether the picture was shared, Saved also says "Only the notes were saved."

**WATCH: a coach's first download is 442 of 450 KB** (435 with the first three pieces). The next lanes will go over it.

## NOT RUN
A real phone, Safari, a real screen reader, a real AI service, the hosted database and storage, two academies with two drafts in the browser.
