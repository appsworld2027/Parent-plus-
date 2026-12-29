# FB16 S5, group 1: No session expiry and Sign out (CP-A4)

**Changed 29 Dec 2026, founder's yes (passed on by P412 and P423): the coach stays signed in on their own phone after the page is closed, in production too. The section "Stay signed in" below replaces the hold on production.**

Status: AI-drafted from the founder's FB16 review (16 Dec 2026, row CP-A4); **not separately approved**. Parent branch `v4plus/fb16-integration`; owner of this lane: P-S5 (auth service, session handling, menu sign-out).

## Why
A coach or parent should never be asked to sign in again on their own phone. On the web (testing only) the session should also last, with a plain Sign out.

## Decisions (AI, reversible, recorded)
- Native already stores the refresh token in SecureStore with auto-refresh (`src/auth/client.ts`); unchanged. A network failure while refreshing is handled by the login SDK and does not sign the user out; only a service-confirmed rejection does (existing QA-DEF-3801 path). NOT RUN as a new test here.
- Web (until 29 Dec 2026 production was held to one tab; REPLACED): production and development keep the sign-in in the browser's local storage. The automated test environment keeps one per tab, which the locked login specs expect, unless `EXPO_PUBLIC_WEB_PERSIST_SESSION=on`; an unknown environment fails closed to per tab. No Vercel variable is needed.
- Sign out: one plain "Sign out" (this device) card on Settings and account, above "Sign out of all devices". It reuses `SignOutButton`, so the unsent-draft warning stays.

## Criteria
| ID | Criterion | Test |
|---|---|---|
| S5-A4-01 | Native refresh token persists in secure storage with auto-refresh (unchanged). | existing `tests/auth.test.ts`; hosted behaviour NOT RUN |
| S5-A4-02 | Production and development keep the sign-in; test and unknown stay per tab. | `tests/auth-session-policy.test.ts` |
| S5-A4-03 | Settings and account shows one "Sign out" that signs out this device. | `tests/component/AccountSettings.signOut.test.tsx` |
| S5-A4-04 | A corrupt stored session leaves the user on the signed-out screen without a crash (existing storage tests). | `tests/auth.test.ts` (existing) |
| S5-A4-05 | Page closed and opened again: still in, no form. A sign-in the version before kept in one tab moves over once and never replaces another. | `testing/v6/stay-signed-in.spec.ts`, `tests/auth-kept-sign-in.test.ts` |
| S5-A4-06 | Unused for 30 days: the sign-in is asked for again (PROVISIONAL, S5-D3). | the same two |
| S5-A4-07 | A stored sign-in that cannot be read goes at opening, so the coach can sign in again. | `tests/auth-kept-sign-in.test.ts` |
| S5-A4-08 | An unfinished password reset still asks for the new password after the page was closed (RC-03). | `tests/component/deviceStorage.place.test.tsx` |
| S5-A4-09 | Another coach signs in in a window beside this one: this one lets go at once. | `tests/component/AuthProvider.otherTabs.test.tsx` |
| S5-A4-10 | A sign-out holds although another tab was just renewing the sign-in. | the same |
| S5-A4-11 | The server ended the sign-in or refuses the account: sign-in page, nothing private, Back included. A second coach sees and sends nothing of the first. | `testing/v6/stay-signed-in.spec.ts` |
| S5-A4-12 | A review saved offline goes once, for its own coach, after reopening. | the same |

## Locked specs affected (for the FB16 contract PR, P210)
`e2e/acceptance/login-signout-change-password.spec.ts` pins per-tab sessions in the test environment; kept satisfied (no edit).

## Stay signed in (29 Dec 2026)
**Where data lies in the browser, and what changes**
| What | Lies in | Change |
|---|---|---|
| Sign-in (access and refresh token) | was the tab, now local storage | Outlives the page; one for the browser, so a second coach signing in replaces the first in every tab |
| E-mail link proofs (PKCE) | local storage, 60 minutes; fallback in the tab | None |
| Note "new password due" | was the tab, now beside the sign-in | S5-A4-08 |
| Typed week, unsent set-up records (`src/v6/week`) | beside the sign-in | Follow it: outlive the page; tagged with the coach. The week goes at sign-out; set-up records (ids and times, no names) wait for their coach |
| Attendance, observation, class, feedback and set-up drafts; look; last opened academy | the tab | None: a closed page still loses them |
| Outbox (reviews, marks, ticks, plans, names) | local storage, locked to its coach, 7 days | Goes by itself at the next opening, no new sign-in needed |
| Sounds and drafts of Record and Review | IndexedDB, by coach | None; another coach signing in removes them |
| Screens read before | memory | None |
| Child and class update chosen in the parent app | the tab, with its owner | None |

**Parent app:** the same code forces the same change. Coach and Parent are one app with one sign-in, so a parent stays signed in too. Nothing else changes there.

**S5-D3, shared phone. PROVISIONAL.** (a) Never ask again: a lent or sold phone stays open for ever. (b) **Chosen: ask again after 30 days without a use.** A coach who opens the app each week never notices. (c) A box "Stay signed in on this phone" on the sign-in page: one more decision for every coach. (d) A PIN at every opening: safest, slowest. Sign-out is the way to leave a shared phone.

**Remaining risk**
- Whoever holds the unlocked phone is in, until sign-out, 30 days without a use, or "Sign out of all devices" from another phone.
- A script running in our page could read the tokens. Before, it needed an open tab; now the tokens also lie there while the app is closed. The site's policy header does not limit scripts yet.
- The 30 days are looked at when the page is opened, by the phone's own clock.
- After a sign-out without a connection the server is not told: the tokens are gone from this phone, but the server's record lives on.
- Drafts in another open tab stay there, locked to their coach, after a sign-out in this one (S-46).
