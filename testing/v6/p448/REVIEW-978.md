# Review of PR #978 "stay signed in" (P448, independent, security eye, 29 Dec 2026)
**Verdict: CHANGES.** Head 8fe4b7987a5af5822ceedb745513f9dca094449e, target `pilot/development` 1f0d8b5ca. Two blocking findings, both in signing out; the rest holds.
Proof: own probes on production builds of the head, of the target and of the join with #965, in a persistent Chromium closed and opened again, with a pretend login service that renews, revokes and knows two coaches. Fictional data only.

## Blocking
**B1. Sign out without a connection does not hold if the page is closed soon after.** With a token older than an hour, the library tries to renew it for 26 s before it removes the sign-in. The coach sees only a grey "Sign out" button. Before this PR a closed page ended it anyway.
- Proof: sign in; Settings; offline; clock 2 h later; tap Sign out; close after 5 s; open again. Head: the coach's Home with their name and classes. Join with #965: the same. Target: the welcome page. Also on the head with a connection and a login service that needs 6 s, closed after 2 s: Home again.
- Why it blocks: a coach hands over the phone believing they are out, and the next person sees everything.
- Way out: write the wish to leave down at the tap, before anything is asked of the network (remove the stored sign-in first, or leave a note that `settleSignIn` obeys at opening). Test both ways of closing. "Sign out of all devices" without a connection was NOT RUN; look at it too.

**B2. Copies of the sign-in stay in local storage after sign-out.** Two tabs that renew at the same moment each write their pieces (`sb-…-auth-token.<time>-<x>.0`); the last index wins, and nothing ever removes the loser's pieces: not sign-out, not `settleSignIn`, which returns when the index is gone. Each holds a refresh token, the e-mail address and the name, readable by any script or person with the phone.
- Proof: browser opened 8 times with two tabs, token 2 h old. After sign-out 1 copy stayed (server answer 150 ms) and 2 (0 ms). With 25 forced renewals: 11 copies after sign-out.
- Why it blocks: "clears the coach's data" is not true, and the document says "the tokens are gone from this phone". No screen reads or shows them.
- Way out: removing the entry removes every piece named `<key>.`, and opening drops pieces that no index names. Test with two real tabs.

## Later list, not blocking
1. Local storage full: signing in is impossible ("We could not reach the server", which is untrue), and a signed-in coach was at the sign-in page after a renewal and a reload. The target worked. Needs about 5 MB, so rare; keep it in the tab when the browser store refuses, or say the truth.
2. A reset link of another coach tells no other tab (`PASSWORD_RECOVERY`, not `SIGNED_IN`): in two windows side by side the first still shows coach A while its requests go out as B. It lets go when it comes to the front. Post 'came' there too.
3. Phone clock ahead at sign-in, then corrected: the 30 days do not count until that date (200 days ahead: still in after 60 unused days). Treat a time in the future as unknown or as now.
4. After the update, a second old tab with another coach opens as the coach whose tab came first; that second sign-in is dropped, not ended at the server. Nothing was sent under the wrong name.

## PASS (run)
- Crash with a half-written review, reopened, signed out, coach B in: nothing of A on screen or in any store (local, session, IndexedDB, Cache); A ended by the server while closed, then B: the same.
- Two tabs: sign-out in one empties the other, Back included; ended by the server with one and with two tabs open; A and B in two tabs: A's tab becomes B, A's waiting review never sent as B; a slow renewal of A does not overwrite B.
- Offline sign-out with a valid token; also with an old one if the page stays open 26 s. Clock: 29 days in, 120 out, back a year still in.
- Reset link closed before the new password asks again at reopening; confirm link; staff invite address; parent and coach page share one sign-in and one sign-out; update from today's build keeps the coach in.
- Kept places: my search of `src` found none that shows one person's data to another. Not in the PR's list: Record settings, own photo, course texts, "seen" marks (by coach or child id, or nothing private).
- Changed tests: they follow the new requirement; none weakened.
- Join with #965 (4cb0501dd): merges without conflict; types; 110 unit and 198 component tests of sign-in; `stay-signed-in` and `look-signout` 7 of 7; locked sign-out, session and recovery specs 45 of 45; `two-tabs` with shared sign-in 2 of 2; four of my own probes.

## Risk that stays, in plain words
- **Stolen or lent phone:** whoever unlocks it is in, for as long as it is used once in 30 days. Cheap: "Sign out of all devices" easy to find, and a time limit at the login service itself, which no phone clock can move.
- **A script in our page can read the tokens**, now also from a sign-in nobody is using. Cheap, before real families: a policy header that allows scripts from our own address only (`vercel.json` has it for `/admin`, not for the app).

## NOT RUN
Password change with the kept sign-in (only the locked per-tab specs ran); an invite accepted to its end; a deleted account apart from a revoked one; all storage blocked; a real phone, Safari, Android; the hosted server; `npm run check` as a whole. GitHub at this head: `fast-tests`, `guard`, `contract-lock`, `validate` green; the eight `touched-screens` parts still queued, so not a pass; none failed.
