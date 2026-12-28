# `v6.6/walk-check` at 6107cad83 against aa443602f: CHANGES NEEDED, one HIGH, one MEDIUM

P357, 28 Dec 2026. "Check and choose" opens at once with what Home knows, on a slow phone.

## Findings

**HIGH: the minute that ends a class moves the recording to the next class, also under the coach's hands.** `src/v6/record/check/useAround.ts`, the effect that chooses the class: while `renewing`, it asks `atOnce(classes, now, ...)` again each time `now` turns, and sets another class without looking at `touched`. When the server answers, that wrong class has begun, so it is kept as `sure`. Nothing says so but the class line; children who are not in the next class are taken off.
- See it: Home knows a class until 17:00 and the next one from 17:00. Open the page at 16:59:30, write, and let the server still be answering at 17:01. The recording belongs to the 17:00 class, before and after the answer. Seen with a component test of mine, with `touched` true and false (both red). The end of a class on a slow phone is just when a coach records.
- Before this commit the class was chosen once, after the server's answer.
- Repair: choose with the time at which the page was opened, kept once (for a `ref`), for all choices of this recording; only another list of classes may change the choice, not the clock. Add this case as a test.

**MEDIUM: Save does not wait for whether the class has a review.** `settling` leaves out the memory, so `reviewed` is false until it is there. A second voice recording of a class that has its review begins as "review"; once the coach has written a word it stays so when the memory says otherwise, and Save hands the sound to the review instead of keeping it as a note. Before, the page waited for the memory.
- Shown: `settling` is false with the memory still on its way (component test, red). What Save then does is by reading.
- Repair: for a voice recording or words, count the memory in `settling` (`known`), and let `renewed` turn a "review" the coach did not choose into "class".

**LOW:** "My teaching" and "Others" need no class, but Save waits for it there too. No worse than before.

## Looked at hardest, as asked, and right
- `agreement` 'asking': no photo or video of a child is saved, shared or shown to the AI before the parent's answer for that class is there; no answer counts as no; without a connection it is "not known".
- `renewed`: an untouched page starts again as if known; what was typed stays; a child on a break goes, with their skills, the share and the points' names; the other class's activity and skills go.
- After Save the class is held still (`ended`), and let go when Save fails.
- `steady`: no chip moves; a tapped activity stays. `peek` reads memory only, and signing out empties it.
- "Add a few words first" brings the box into sight and focus.

## Ran on 6107cad83
Typecheck clean; 83 unit tests (`v66-check*`), 167 component tests (`V66*`), 47 browser tests (`check-step`, `record-video`), all pass. My three component tests are red (temporary, not kept).
NOT RUN: a real slow phone, Safari, the hosted services, the full suites.
