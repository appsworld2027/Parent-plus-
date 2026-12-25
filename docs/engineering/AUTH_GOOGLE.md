# Sign up with Google: off now, real by one switch

Founder, 24 Dec 2026: "Keep it simulator with endpoints ready for google apis". Later that day Chrome marked our test address as a dangerous site, and the founder asked to change what is a real potential issue. A Google button that does not lead to Google, beside a password form, is what fake sign-in pages have, so the button is off on every address people open. Not proven to be Google's reason. The simulation stays in the code for our own tests (`EXPO_PUBLIC_GOOGLE_AUTH=simulated`, set in `playwright.v6.config.ts`).

| `googleAuth` in `config/public-client.json` | What a coach sees |
|---|---|
| `"simulated"` (our own tests only) | V6's button with its SIMULATED tag on Create account. A tap opens a practice account (`google-practice-...@example.test`, marked `google_simulated`) and goes on to Your profile, as V6 does. Google is never asked. The practice account ends when the coach signs out, or closes the page where the build keeps a sign-in per tab; the app says so at the start and asks before every sign-out. Not on Sign in, and not while an invitation waits: it would be spent on an account nobody can open again. Only on the development project |
| `true` | The real Google sign-up and sign-in on both screens, no tag |
| `false` (now) | No button |

`EXPO_PUBLIC_GOOGLE_AUTH` (`simulated`, `on`, `off`) overrules it for one build.

## What is ready

- Start: `startGoogleSignIn` (`src/auth/googleAuth.ts`) asks Supabase Auth for the Google page and opens only an `https` address.
- Return: `/auth/callback` in the browser and the app's own link on a phone; the code is exchanged by the app's sign-in link handler (PKCE).
- Google's own return address, to enter in Google Cloud: `https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/callback`.

## To switch on (founder, once)

1. Google Cloud: an OAuth client of type "Web application" with the return address above.
2. Supabase, Authentication, Providers, Google: enter the client id and secret there. Never in this repository or a chat.
3. Supabase, Authentication, URL configuration, allowed return addresses: `https://<the app's address>/auth/callback**` for every address the app runs on (the two stars matter: the app adds `?module=coach`), and `parentplus-coach://auth/callback**` for the phone app.
4. Set `googleAuth` to `true` and run a real sign-up, and one that is cancelled at Google (today the message then speaks of an e-mail link). A Google coach has no password: "Change password" must lead to Forgot password. **NOT RUN until then.**

The value in the file is `true` or `false`, never `"simulated"`: `tests/auth-google.test.ts` checks it (TECH_DEBT.md, DEBT-24).
