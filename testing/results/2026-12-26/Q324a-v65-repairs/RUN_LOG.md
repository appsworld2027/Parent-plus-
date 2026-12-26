P324, run log

Build under test: 735ae034 (v6/v65-build, 26 Dec). Fictional data only; nothing hosted was contacted.
Local services: testing/v6/w7/stack/up.sh, 302 SQL files, sign-in and REST images from Docker Hub (digests as in Q321a). Fixtures 18090, real services 18092.
Probes: testing/v6/p324 (run.sh, week, voice, paper, rules, readers); testing/v6/p321 for 13531 and 13854.
My own slips, corrected before the results: a syntax error in the seeding line; the renewal was first tried on seeded classes, which the app never renews, then on a class the app made.
Seen, not a new fault: a class refused in the middle (14991) stands in Classes with its two weeks; that it is not finished is said at the next opening, not in Classes (same cause as 14990).
NOT RUN: a real microphone and its real errors (14997 is simulated); a real phone; the hosted reading by AI (the fixed rules only).
npm run check on this commit, its parts side by side (testing/v6/p324/check.sh): all green but two tests, tests/v6-screen-titles.test.ts and tests/component/V6ParkedScreens.test.tsx. Both fail alone too and name the screens published and pubshare, which are not built yet (LANES.md, "Still to come"). 11,268 unit and 3,055 component tests passed.
Prepared for section 10, not an acceptance run: testing/v6/p324/address.py (lines 2 and 3, server part).
