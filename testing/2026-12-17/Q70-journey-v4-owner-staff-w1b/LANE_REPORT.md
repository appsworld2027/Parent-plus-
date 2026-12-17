# Lane Q70 (journey-v4-owner-staff-w1b): Academy owner and staff, cells J-AO-9-V4, J-AS-1/3/4/5/9-V4

Build: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview parent-plus-varcel-o2jl6n2bj (V4+ on by default; the app showed the V4-style Today with V4+ cards for staff), backend parentplus-dev. Own accounts qa-q70-owner, -admin, -coach, -coach2, -ownerb @example.test; 390px Chromium. Fictional data left in place.

## What ran (59 rows in RESULTS.csv): PASS 32, FAIL 19, BLOCKED 4, NOT RUN 3, NOT APPLICABLE 1
- J-AS-1: add staff by email (unknown, malformed, duplicate, self, no batch), removal with confirm, removed user's open session and reload, two-academy person (Beta owner and Sunrise admin) space switcher and isolation, assistant invite link (create, join, reuse, fake token).
- J-AS-3: coach Today, Students, attendance save and reload, owner view, coach attempts at owner-only actions, safety notes, admin view.
- J-AS-4: coach and admin feedback, class announcement.
- J-AS-5: admin Fees (view, invoice, payment, create, void), coach Fees surfaces and Reports, Settings.
- J-AO-9 / J-AS-9: two-device stale attendance save only.

## Headline findings (12 drafts in DEFECT_DRAFTS.csv)
S2: coach staff cannot see a child's safety note (D01); no staff member can write feedback (D02). S3: coach roster has no batch names (D03), owner-only buttons with misleading retry (D04), admin refused on all money writes (D05, extends QA-DEF-6340), list_pending_changes missing on dev (D06), staff onboarding and removal dead ends (D07). S4: D08-D12.
Isolation held: removed coach saw no children, Beta and Sunrise spaces stayed separate, assistant link single use. No S1 found.

## Not run and why
Offline/reconnect, expired session, two-tab duplicate announcement, holiday cancel failure, parent-side visibility of staff feedback: the dev backend stopped answering (auth health timed out for over 5 minutes, preview returned 403) at the end of the session, so these are BLOCKED(backend) or NOT RUN. Admin announcement card not confirmed (BLOCKED). QA-DEF-6331, 6337, 6340 already cover parts of the failure rows.

## Honest limits
Phone viewport only; no 360 or 1280 spot check; no a11y or contrast pass beyond what showed in screenshots; several first-run script regexes were wrong and were corrected on reading the real text (noted in reasons); pages are slow (class screens 10-45 s on first open), which made timing-based checks flaky. The V4 flag-off look was not separately isolated.
