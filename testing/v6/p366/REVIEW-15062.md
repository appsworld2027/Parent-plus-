# Independent review of the wrong-child repair (QA-DEF-15062), 29 Dec 2026, 05:07 UTC

By a fresh sub-agent of P366 that wrote none of the code; copied here by P314, wording kept, layout shortened. **Verdict: DO NOT MERGE (commit 9afb399cd).** The core fix works, but it opens a new way to lose words. "Replayed" = old and new `formStore` run side by side with a scratch script.

## Blocking
1. **NEW with this commit: words begun for B are overwritten and lost** (replayed). `formStore.ts:94`, with `formStore.ts:100`.
   - Steps: open "Share feedback for A", tap chip B, type "one", leave. Open for A again: A is shown empty, "one" waits under B. Tap chip B: the box is EMPTY. Type "two", leave. Open for A a third time: line 94 does `forms.set('batch|B', …)` over the waiting "one". Opening B then shows only "two"; "one" is gone, with no warning.
   - Before this commit the same steps kept "one" on screen (result "onetwo").
   - Cause: `turnTo` brings waiting words back only if either form came from a review (`back = !!waits && (theirs || !!waits.from)`), and line 94 never checks whether something already waits. The whole-group chip follows the same code (key `batch|`), by reading.
   - Fix idea: in `turnTo`, bring back what waits when the current form is not `busy`; where both have words, never overwrite the waiting ones (lines 94 and 101). Add the steps above as a test.
   - The overwrite itself is OLDER via a third child C, or with B's words begun from B's own page (replayed: old and new both lose them). The fix should cover those too.
2. **THERE BEFORE, not fixed: Edit after Preview does not keep the chosen child when Feedback was opened from a review** (replayed). `formStore.ts:101` and `:93`, `fromReview.ts:27`.
   - Steps: Saved, "Write to parent" for A, A's kept lines are filled in. Tap chip B, type for B, Preview, Edit: the screen shows A with A's words.
   - Cause: `turnTo` creates B's form with `openedFor: B`, so on the way back `openedFor !== A` and the form turns to A. B's words wait and return on tapping B: nothing is lost or sent wrongly, but "going back keeps the child chosen there" is broken.
   - The new "way back (review)" component test passes only because its mock has no review words.
   - By reading, the same happens with two Feedback openings on the Back stack (A with B chosen, then C's page, then Back twice): A is shown, not B.
   - Fix idea: remember the chosen child per `params`, next to `visits`, instead of inferring it from `openedFor`.

## Not blocking, all there before
- `SavedNotes.tsx:46`: "Write it again" calls `keep` over the class's form, so typed, unsent words for another child in that class are replaced (only voice is set aside). Lost words, outside this commit; worth a ticket. By reading.
- `VoicePanel` `onLate` / `formStore.ts:106`: words heard after leaving go into whichever form the class now has, so B's transcript can appear in A's form. It does not reach the wrong parent: sentences without a name are marked `nameUnclear` and the coach is asked (`spoken.ts:16`). The new reopening makes this slightly easier to reach.

## Checked by reading, no finding
`params` is a new object for `go`, `replace` and `tab`, the same object on Back and on `to` when that screen is behind; navigation is not saved over a reload. StrictMode or a cancelled effect does not use up `firstTime`; `begins` and `now` reset together; a storage read that never answers would hang the screen, as before. Sign-out and another academy stay separate; harm lines and voice are set aside, not dropped; `review` takes message and child from the same form. All callers that name a child (`StudentScreen`, `Saved`) pass fresh `params`; `TodayBody:111` and `DayActions:34` name no child.

## Not checked
A browser or device run, Playwright and the repository's vitest tests, real slow storage, native Back, and the class changing while Feedback stands open beyond reading.
