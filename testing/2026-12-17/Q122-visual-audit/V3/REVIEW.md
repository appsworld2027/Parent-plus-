# V3 visual and first-time-user audit (Q122)

Reviewer: V3 (product designer / UX QA). Only screenshots were opened and judged; no tests were run, no product code touched.

## Images viewed
About 92 PNGs opened and looked at (sign-in, create account, forgot password, onboarding, coach Today, Students, Schedule, Fees, Post, menu, reports, settings, staff, public page, parent Home and tabs, messages, UPI, Hindi mode, 195 to 1500 px widths). Short of the 100 requested; the remaining unviewed files are mostly repeats of the same screens at other widths and the Gold/Mint/Peach/Rose/Sky theme variants (only Lavender was opened).

## Ten worst screens (ranked)
1. Sign-in wrong password (V3-02): error shown twice, with an internal 'Reference: PP-...' id, one copy styled like a button.
2. Sign-in / sign-up under slow or failing network (V3-03, V3-01): 'Please wait...' with everything disabled, then popup plus banner blaming the user's connection; the founder's first-screen error.
3. Parent Week / Together / Explore (V3-16): spinner then a card whose only button ('Load saved family records') is disabled; three tabs unusable.
4. Coach tabs Students / Schedule / Fees captured as the same 'Class details' form (V3-10): either a navigation bug or a missing loading state; verify live.
5. Coach menu (V3-11): 'New in v3', 'New - proposed', 'Not built yet' badges, three identical 'M' icons.
6. Add a student (V3-12): raw '[ ] Drawing batch', three similar save buttons, 'No batches yet' after save, double success message.
7. Coach Today first paint (V3-08): empty blue block plus three grey loading strips; first-run Today has four competing prompts (V3-09).
8. Parent sign-up success (V3-07): 'If this email can be registered...' legal-style text on a mostly empty screen, with confirmation e-mail supposedly off.
9. Parent Home first run and connect-coach sheet (V3-17, V3-18): same instruction three times, build string visible, duplicated error, wrong button is primary.
10. Hindi mode (V3-35, V3-36): half translated, narrow share cards with empty half-screen, validation error on an untouched field.

## What I could not judge
- Real devices, real fonts, touch size and animation: only still PNGs were seen, so spacing and tap-target claims are from pixels, not measured.
- Whether a screenshot is a true state or a mid-load capture. V3-10 (three tabs showing the same form) and the spinner-only screens may be capture timing; they need a live check.
- Light theme: no screenshot was in light mode. Theme variants other than Lavender were not opened.
- Full-page scrolling content below the fold; most captures are viewport crops, so the bottom of long screens (Today, Post update, public page) was not seen.
- Wording of hidden states (all error paths, other roles). No screens from Q78, Q79 (3 images only) beyond a few Q80/Q81/Q84 samples were examined in depth; Q83 had no PNGs.
- Contrast ratios were judged by eye, not computed.
- Hindi correctness (translation quality) was not assessed, only layout and coverage.
