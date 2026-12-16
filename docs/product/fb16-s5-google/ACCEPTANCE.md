# FB16 S5, group 3: Google sign-in and sign-up behind a flag (CP-A1)

Status: AI-drafted from the founder's FB16 review (16 Dec 2026, row CP-A1) and P210's directive (no feature may need a founder step to be usable by testers); **not separately approved**. Parent `v4plus/fb16-integration`; lane P214.

## Decisions (AI, reversible, recorded)
- **Apple sign-in is not built**: it needs a paid Apple Developer account (no-budget directive). **Phone OTP is not built** (paid SMS).
- **Flag:** `EXPO_PUBLIC_GOOGLE_AUTH=off` hides the button, `=on` shows it, unset follows `googleAuth` in `config/public-client.json` (absent = off). The button is hidden, never broken, while no Google client exists, so nothing else is blocked.
- **Built with a fake provider:** the app asks the login service for a Google sign-in (`signInWithOAuth`, PKCE, `skipBrowserRedirect`) and opens the returned **https** address only. The one-time code returns through the existing link handler (`parseAuthLink` + `exchangeCodeForSession`), so no new token path exists. No client id or secret is in the repository.
- **Fail closed (C9):** a provider error, a missing or non-https address, or a thrown error leaves the person signed out with one neutral message that never names the provider detail.
- Google sign-up creates the account the first time (same call); the existing workspace setup then runs.

## Criteria
| ID | Criterion | Test |
|---|---|---|
| S5-A1-01 | Flag off hides the button everywhere with no network call; on shows it; unset follows the config value. | `tests/auth-google.test.ts`, `tests/component/AuthGate.google.test.tsx` |
| S5-A1-02 | "Continue with Google" shows on sign-in and sign-up (not recovery) and starts the Google sign-in with the app's redirect. | component test, unit test |
| S5-A1-03 | Provider failure, missing or non-https address, or a throw: one neutral message, stays signed out, password form still works. | both tests |
| S5-A1-04 | No client id or secret in the repository. | review (no key in diff) |

## What the founder must supply (ONE need, not a blocker for testers)
In Supabase Auth on `parentplus-dev`: enable the Google provider with a Google OAuth client id and secret, and allow these redirect URLs: `parentplus-coach://auth/callback` and the web origin `/auth/callback`. Then set `googleAuth: true` in `config/public-client.json` (or `EXPO_PUBLIC_GOOGLE_AUTH=on`). Until then the button stays hidden.
