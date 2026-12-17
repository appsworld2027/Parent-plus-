# FB16 UX: sign-in, sign-up, errors, shell (17 Dec 2026)

Lane: UX build (Dev + UI/UX). Source: the founder's 33 comments on the Vercel preview of `MM/development` @ cfd8cd0 and the browser-console screenshot. Branch `v4plus/fb16-ux-signin`, parent `v4plus/development`, start SHA 3b755fe1. AI-drafted, not separately approved. Decisions are PROVISIONAL (AGENTS.md A5): one line each, options below.

## Root cause of the 401 loop
The sign-in screen offered "Explore interface preview", which mounts the whole signed-in app with no session. The Today screen then called the authenticated RPC `list_message_inbox` with only the public key: HTTP 401, "Messages could not be loaded", and a Try again button that could never work. Fix at both ends: (1) the preview is a developer tool behind `EXPO_PUBLIC_DEV_PREVIEW=1` and never in production, so real users never reach it; (2) the inbox makes no call without a session, treats 401/403/JWT errors as "sign in", never as "try again", and never retries by itself.

## Options and decisions
| ID | Question | Options | Decision (A5) |
|---|---|---|---|
| UX-D1 | Screen shape | A compact single screen that fits 375x667, sign-in and sign-up as modes of one component. B Separate screens per task. C Wizard. | **A.** Least movement; sign-up adds only a confirm field. |
| UX-D2 | Greeting | A From a device flag set after a real sign-in or sign-up (localStorage on web, secure store on phone). B From a cookie. C Always neutral. | **A.** First visit: "Welcome to Coach Plus" + one benefit line. Returning: "Welcome back." Never "welcome back" to a first-time device. |
| UX-D3 | Logo | A New original SVG tile and chevron in the app-icon blue. B Reuse `assets/icon.png` (has construction guides, not a clean logo). | **A** (`src/ui/BrandLogo.tsx`), 64 px on sign-in, 44 px compact, 36 px in the top bar. No paid asset. |
| UX-D4 | Password reveal | A Eye icon inside the field, auto-hides after 5 s (also restarts on typing). B Separate button. | **A.** Accessible names stay "Show password" / "Hide password". |
| UX-D5 | Errors | A Inline under the exact field, red text on yellow. B Block under the form. | **A.** Wrong password under Password; unconfirmed email under Email; mismatch under Confirm password; rate limit and network below the buttons. |
| UX-D6 | Create account while incomplete | A Looks dimmed but is tappable: a tap shows every field error plus "To continue, enter…". B Truly disabled (taps do nothing). | **A.** Disabled buttons give no help; also keeps the control reachable to assistive tech and to the locked e2e specs. |
| UX-D7 | Interface preview | A Remove from real builds, keep for developers behind a flag. B Rename and explain. C Keep. | **A.** It has no purpose for a real coach and caused the 401 loop. e2e config sets the flag. |
| UX-D8 | Sign out | A One place: pinned footer of the menu root (always visible, outside the scrolling list). B Keep in Settings and on setup. | **A.** Removed from Settings and account (Sign out of all devices stays) and from the setup screen; setup gets a Back arrow that returns to sign-in. |
| UX-D9 | Dev badge | A Show only when the dev flag is on. | **A.** |
| UX-D10 | Back | A Header Back on every sign-in sub-screen, setup and the coach top bar, accessible name "Back". | **A.** |
| UX-D11 | Google | A First button when the S5 flag is on; absent otherwise. | **A.** Apple: not built (needs paid developer account). |

## Copy
Removed: "A little more connected", "Make yourself at home", "A calmer teaching day starts here", "More time for the little things", "Your coach workspace", "Create your owner account, then set up your academy", "Sign in to keep your classes and parent feedback together", "Development preview". Plain replacements are listed in the PR body.

## Known conflicts with locked acceptance specs (C3: not edited here)
`e2e/acceptance/login-*.spec.ts` pin the heading "Welcome back." on a fresh device (now "Welcome to Coach Plus" on a first visit), "Your academy, your way." and "Create my workspace" on setup, and "Opening your workspace…". The founder directive (device-state greeting, no "workspace" wording) outranks them; they need the founder-requested contract PR.
