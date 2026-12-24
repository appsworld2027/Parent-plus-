# Sign up with Google: simulated now, real by one switch

Founder, 24 Dec 2026: "Keep it simulator with endpoints ready for google apis".

| `googleAuth` in `config/public-client.json` | What a coach sees |
|---|---|
| `"simulated"` (now) | V6's button with its SIMULATED tag on Create account. A tap opens a practice account (`google-practice-...@example.test`, marked `google_simulated`) and goes on to Your profile, as V6 does. Google is never asked. After signing out the practice account cannot be opened again; the app says so. Not on Sign in. Only on the development project |
| `true` | The real Google sign-up and sign-in on both screens, no tag |
| `false` | No button |

`EXPO_PUBLIC_GOOGLE_AUTH` (`simulated`, `on`, `off`) overrules it for one build.

## What is ready

- Start: `startGoogleSignIn` (`src/auth/googleAuth.ts`) asks Supabase Auth for the Google page and opens only an `https` address.
- Return: `/auth/callback` in the browser and the app's own link on a phone; the code is exchanged by the app's sign-in link handler (PKCE).
- Google's own return address, to enter in Google Cloud: `https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/callback`.

## To switch on (founder, once)

1. Google Cloud: an OAuth client of type "Web application" with the return address above.
2. Supabase, Authentication, Providers, Google: enter the client id and secret there. Never in this repository or a chat.
3. Supabase, Authentication, URL configuration: the app's address with `/auth/callback` is allowed.
4. Set `googleAuth` to `true` and run a real sign-up. **NOT RUN until then.**

Before launch the value must be `true` or `false`, never `"simulated"` (TECH_DEBT.md, DEBT-24).
