# P357 (independent reviewer): #938, `v6.6/picture`, c6bd924d9

**Verdict: MERGE**, on a green `ready-to-merge` of this commit (still running when this was written; the two red unit tests of dab87a0d1, `testing/v4/unit/contracts`, are green here). M1 and the LOW points go into lane G's next hand-in. Scope: the parent's side only. The SQL it carries is `v6.6/database`, reviewed by P344 (#930), not read again here.

## What was done
The browser attacks ran on dab87a0d1; nothing under `src/parent`, `src/ui` or its own browser test differs in c6bd924d9. On c6bd924d9: 9 component, 8 unit, 10 browser tests of the builder pass. My own: 28 browser cases with a fake server of my own; what they saw was read, not asserted.

- **Compared** the card with V6.6's `ppCard` side by side: same words, places and height (362.4 on both with 140 letters); 320, 390, 430 and 195 wide, no overflow. The crop of a portrait picture is V6's own.
- **Requests:** 30 pictures in the feed ask for one; links live 10 seconds and are never shown as text.
- **What stays behind:** after showing, withdrawal, change of child and sign-out no picture, caption, path or link in the page, localStorage, sessionStorage, IndexedDB or Cache Storage.
- **Withdrawal:** gone after 29.6 s while looked at, at once when the app or the card comes back. 401, 403, 500 and offline take nothing away and recover; 42501 takes both away.
- **Ways out:** right click, drag, middle click, select and copy give nothing; no link, button, share or download on the card. Printing the page shows the picture; no control of the app offers it.
- **Right child:** only the open child's card. **Agreement:** words of 6.6, off, saved only after confirming, separate for each coach; an older server keeps three questions; a failed read cannot be saved over.

## Findings
**HIGH:** none.

**MEDIUM 1. A withdrawal is silent, and an untrue sentence can stay.** `src/parent/SharedPicture.tsx:34`, `src/parent/ParentApp.tsx` (`onGone`). The row leaves the feed in the same step, so "This picture is no longer shared with you." is never drawn or read aloud; after opening from a notice, "Your child's reviewed class update is ready below." stays. The component test passes only because its `onGone` is a mock. Repair: `onGone` also calls `setNotice(shipped('picture.no-longer-shared'))`; one test through ParentApp. Privacy is right, so it does not hold the merge.

**LOW**
1. `SharedPicture.tsx:23`: the 200 point margin has no effect, the feed scrolls in its own box; the parent sees "Opening…" each time. Give that box as `root`, or drop the margin.
2. A picture that keeps failing is announced again every 30 s, and the frame is black without words between tries. Keep the message until the picture is there.
3. `SharedPicture.tsx:19`: on a phone's app `near` depends on `IntersectionObserver` being absent. Start it true when `Platform.OS !== 'web'`.
4. No retry when the network comes back: up to 30 s of waiting.
5. "an already-open preview can last up to 60 seconds" (older than this change): it is 30 for this picture.

## NOT RUN
A real phone, Safari, Firefox, a real screen reader, the hosted database and storage, two parents live, the browser's HTTP disk cache, the installed app.
