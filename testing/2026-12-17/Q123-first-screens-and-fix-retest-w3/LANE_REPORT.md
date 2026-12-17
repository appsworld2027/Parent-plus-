# Q123 first-screens-and-fix-retest-w3: lane report

Build ed5e4d99e9ef8ad6d1005246c3c7cc02cc7c219f, preview parent-plus-varcel-q5nnqd929 (dpl_9JkZxRsxJ28DMJG3Ef9LdE821u1z), backend parentplus-dev. Run 17 Dec 2026 (UTC), accounts qa-q123-* only. Output: RESULTS.csv (43 rows: 23 PASS, 18 FAIL, 1 NOT APPLICABLE, 1 NOT RUN), DEFECT_DRAFTS.csv (13 new drafts), scripts/, evidence/.

## Founder complaint (popup + red box + PP- reference on first screens)
- #647 and #645 worked for the popup and the duplicate: wrong password, unknown account, server 5xx, offline and slow sign-in each show ONE inline yellow box, no popup. The reconnect screen is one calm card (V2-07 main problem FIXED).
- Still wrong: the PP- reference is shown on a plain wrong password and on the reconnect card (D-01); server 5xx and offline use the same "Check your connection" text (D-02, QA-DEF-6356 residue); "Save or close your current form before switching spaces." still appears during every sign-in/sign-up wait (QA-DEF-6441 STILL FAILS); sign-in page top switch still reads "Sign up as a Coach/Parent".
- New first-screen problems: existing e-mail sign-up says "Check your email" for an e-mail that never comes (D-03); onboarding resume loses the saved name and shows "Enter your name." (D-04); a persistent "Signed in" popup covers onboarding (D-07); new parent sees coach wording and no connect step (D-05).

## Retest verdicts (RT rows)
FIXED: 6345, 6346, 6348 (due date), 6435, 6440, 6442 (duplicate), 6307, 6308, 6324, 6325, 6332, 6315, 6317, Q69-D-01, V2-20.
STILL FAILS: 6349 (batch fee Rs 9,99,99,999 accepted), 6441.
PARTIALLY FIXED: 6356 (deadline now ~10 s, one message; wording not honest), V2-07.
Caveats on fixed items are in each row (for example 6348 copy still says "Due on the 10th" while due date is 24 Dec).

## What ran
UI (Playwright, chrome, 390 main, 360 and 1280 spot): landing, sign-in (empty, wrong password, unknown, busy, 500/503/offline/45 s delay, rest 503 reconnect), sign-up coach and parent (empty, short, mismatch, existing e-mail, success), onboarding 3 steps, first Today, forgot password, Enter key, double tap, long and spaced e-mail, Back, reload, unknown path. Owner Fees create invoice, invoice and receipt; parent Home, Fees, Pay, I have paid, Receipts; coach staff Post, Students, profile; guest page. API: voice-retention, set_fee_plan, batch fee, unicode names, coach feedback queue, claim confirm, parent link approve.
Cross-role chain walked: owner invoices Rs 1,500 -> cash Rs 400 -> parent sees total/paid/left -> parent "I have paid" -> owner confirms -> invoice Paid, Balance 0 -> parent Receipts lists both; coach note -> owner queues -> parent sees both updates.

## What did not run, and why
- Hindi on first screens (no language control before sign-in): NOT APPLICABLE. Screen reader and focus-ring pass: NOT RUN (Q93 covers).
- Coach-role "Review and share" in the UI: my script could not find the form field, so only the API result (403) is recorded (RT-20, D-11) and intent vs matrix is unconfirmed.
- 6349 UI path (Batches form) not walked; REST insert used, as in Q110. 6442 live-region mount timing not provable with DOM polling.
- Public-network behaviour (real slow 3G) simulated by route delays, not by real throttling.

## Honest limits
Backend was fast this run (sign-in token about 0.5 s, Today in 1.7 s), so the founder's original slow-backend popup could only be reproduced by simulated faults. Each FAIL was seen on at least two screens or runs (sign-in notice on 4 screens, PP- code on 6 runs); single-run items: D-04, D-06, D-11. Screenshots are viewport captures; inner scroll areas are not fully captured. Test data stays on parentplus-dev (qa-q123-* accounts, academy QA-Q123 Academy, page /c/fractions-club); no cleanup.
