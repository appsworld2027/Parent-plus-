# FB16 S5, group 1: No session expiry and Sign out (CP-A4)

Status: AI-drafted from the founder's FB16 review (16 Dec 2026, row CP-A4); **not separately approved**. Parent branch `v4plus/fb16-integration`; owner of this lane: P-S5 (auth service, session handling, menu sign-out).

## Why
A coach or parent should never be asked to sign in again on their own phone. On the web (testing only) the session should also last, with a plain Sign out.

## Decisions (AI, reversible, recorded)
- Native already stores the refresh token in SecureStore with auto-refresh (`src/auth/client.ts`); unchanged. A network failure while refreshing is handled by the login SDK and does not sign the user out; only a service-confirmed rejection does (existing QA-DEF-3801 path). NOT RUN as a new test here.
- Web: the session was deliberately per tab (sessionStorage). For development builds only it now lives in localStorage (survives reload and new tabs, no idle timer). A preview build can opt in with the explicit flag `EXPO_PUBLIC_WEB_PERSIST_SESSION=on` (P210 sets it on the Vercel preview; never effective in production). Test (Playwright, locked login specs) and production web keep per tab until the launch review (DEBT-21 neighbour); an unknown environment fails closed to per tab (`webSessionScope`).
- Sign out: one plain "Sign out" (this device) card on Settings and account, above "Sign out of all devices". It reuses `SignOutButton`, so the unsent-draft warning stays.

## Criteria
| ID | Criterion | Test |
|---|---|---|
| S5-A4-01 | Native refresh token persists in secure storage with auto-refresh (unchanged). | existing `tests/auth.test.ts`; hosted behaviour NOT RUN |
| S5-A4-02 | Development web builds use persistent storage; test, production and unknown use per-tab (locked login-signout spec stays 15/15). | `tests/auth-session-policy.test.ts` |
| S5-A4-03 | Settings and account shows one "Sign out" that signs out this device. | `tests/component/AccountSettings.signOut.test.tsx` |
| S5-A4-04 | A corrupt stored session leaves the user on the signed-out screen without a crash (existing storage tests). | `tests/auth.test.ts` (existing) |

## Locked specs affected (for the FB16 contract PR, P210)
`e2e/acceptance/login-signout-change-password.spec.ts` pins per-tab sessions in the test environment; kept satisfied (no edit).
