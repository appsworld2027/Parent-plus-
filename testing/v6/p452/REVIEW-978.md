# Review of the repair of PR #978 "stay signed in" (independent, 29 Dec 2026)
**Verdict: CHANGES, in tests only.** Head 5e87ac4e2, base a47e5a9bf. B1 and B2 are repaired and no blocking fault was found in the app. But the full GitHub run cannot turn green at this head: one step that is skipped on a draft fails every time. After that repair the app code needs no third look, as long as it does not change.
Fictional data only. Production builds of the head, of 8fe4b7987, of the base and of the join with `pilot/development` a8aa622c6, in a persistent Chromium closed and opened again. The probes are those of `review/p448` and mine in `probes/` (they use its `kit.ts`; put `HEAD` on your own build).

## Must be repaired before the merge
**T1. `testing/v6/offline-work.spec.ts:79` and `testing/v6/look-signout.spec.ts:34` no longer find the time inside the stored sign-in.** The sign-in is now one entry; both tests look for the old web-address spelling (`%22expires_at%22`), and the first also skips every entry that begins with `{"version"`.
- Proof: `V6_SHARED_SIGN_IN=1`, "an old sign-in that cannot be renewed without a connection is not a sign-out": fails at the head (offline-work) and on the join (look-signout), at the helper's own check. The job `app-builds` (`checks.yml`, "Offline tests with the sign-in shared over tabs") runs offline-work that way; it is skipped on a draft, so the green draft does not show it.
- The app is right: with the helper able to read the new entry, both tests pass at the head.
- Way out: replace `\"expires_at\":<number>` in the entry as well, and drop the skip.

## B1 and B2
| Probe | Head | Join a8aa622c6 |
|---|---|---|
| S1 offline, old key, closed after 5 s | PASS, nobody in | PASS |
| S2 slow login service, closed after 2 s | PASS, nobody in | PASS |
| R2 time until the sign-in is gone (was 26 s) | PASS, at the first look, 1 s | PASS, 1 s |
| P10 25 renewals in two tabs | PASS, never more than 1 copy, 0 after | PASS |
| Q10 browser opened 8 times with two tabs, 0 and 150 ms | PASS, 0 copies after | PASS |

## Later list, not blocking
1. **Two coaches in two windows side by side:** the window of the first coach sometimes goes on as that coach (4 of 20 tries at this head; 14 of 20 at 8fe4b7987 under more load, so not new). It gets the message "came" before the browser shows it the new sign-in, looks once, and does not look again until it comes to the front. Meanwhile its requests go out as the second coach. Proof ZT (`["came", false]`), Y1, Y6. Not blocking: what the first coach saves is kept under their own name and is not saved as the other; coming to the front repairs it, which on a phone always happens. Only the sorting of the words was asked under the other sign-in. Before the PR each tab had its own sign-in. Way out: look again on the browser's `storage` event for the sign-in, which `client.ts` already hears.
2. The server hears of a sign-out by an ordinary request; if the page closes at that moment it may not arrive (written in the document). `keepalive` on that request would cost nothing.
3. A page whose storage was full keeps the sign-in in its own tab, where another tab's sign-out does not reach it. Read in the code, not tried.

## Looked at in the difference
- Another coach sees data: P1, P3, P4, P7, R4, T1, T3, T5, Y2: PASS. A half-written review, sign-out offline, closed 0 and 100 ms after: no word of the first coach stays, the second sees and sends nothing.
- Lost unsent reviews: P4, P9, W1 (old key, no connection: the sign-in stays and works later), and the PR's own two tests: PASS.
- A sign-in that cannot be ended: Y3 "all devices" offline, closed at once: out; left open, it says truthfully that other devices may still be in. Y4: the server ended it; the same coach signs in again, stays in, and can leave. P8 and Q8 full storage: signing in works.
- Parent: T4: stays in, and goes out with the coach page: PASS. Signing out from the parent page itself: NOT RUN (the pretend server gives no parent page with that button).
- R5 (clock 200 days ahead) still stays in with the pretend server, whose keys carry no time of issue; the unit tests with such a time pass.
- P2 and T2 failed once each: P2 ran out of its 75 s on a busy machine and passes with 120 s; T2 is later item 1.

## Tests
- Head: types PASS; unit tests that touch `src/auth` or `src/deviceStorage`: 1,682 of 1,682; component tests of the sign-in: 218 of 218.
- Join with a8aa622c6: no conflict; types PASS; unit 835 of 835; component 218 of 218; `stay-signed-in` 9 of 9, `two-tabs` 2 of 2, `look-signout` 2 of 3 (T1).
- Shared sign-in at the head: `offline-work` 14 of 15 (T1), the five other "offline" files 59 of 59.
- No test was skipped, removed or made weaker. "No room" now expects the sign-in to stay in the tab instead of being dropped: a new wish, tested more than before.
- GitHub at 5e87ac4e2: 23 parts succeeded, none failed, all twelve `touched-screens` among them (`stay-signed-in` 9 of 9). Skipped on the draft: `app-builds`, `foundation`, `v6-screens`, `earlier-screens`, `ready-to-merge`.

## NOT RUN
A real phone, Safari, Android; the hosted login service; the full GitHub run; `npm run check` as a whole; a phone that loses power at the tap.
