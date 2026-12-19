# Q122 V1 visual audit

Images viewed: about 112 PNG screenshots (Q68 36, Q71 28, Q73 22, Q76 3, Q69 12, Q70 12 and a few repeats). Findings: 35 (S2 6, S3 19, S4 10) in FINDINGS.csv.
Viewed all sign-in, create-account, onboarding, Today, student, class/attendance, fees, feedback, parent Home, public page and menu screens listed in the brief.

## The founder's first-screen error
The sentence 'This request could not finish. Check your connection and try again. Reference: PP-...' is the fallback in src/auth/flows.ts line 11 (and AccountSettings.tsx line 68). No lane screenshot in these folders shows it: first screens (Q68-J1-01, explore--signup, Q71-J1-01) are clean, and errors appear only after a tap. The nearest captures are 'Check your email and password... Reference: PP-9GKK8R-1' (shown twice) and 'The action could not be confirmed... Reference: PP-637141-1'. So QA never captured the founder's screen; the audit cannot prove or disprove it from images alone. It needs a live run with a slow or failing auth backend (QA-DEF-6356 says 20-63 s waits).

## 10 worst screens
1. V1-03 Attendance safety note card (Q68-J3-02): near-white text on cream, allergy unreadable.
2. V1-01 Sign-in / create-account errors (Q68-J1-11, J1-03): same error three times, 'Action needs attention', PP- reference.
3. V1-02 Public page link opens sign-in; failed page is blank with no Retry (Q76 probe, J-GU-9-R16).
4. V1-04 Public enquiry form with no field labels (Q73-J6-06).
5. V1-05 and V1-06 Coach-role staff: empty batch list, 'not provided' safety facts, connection message for a permission failure.
6. V1-07 Check-your-email wall after sign-up: huge empty space, conditional wording, greyed countdown.
7. V1-08 Sign-in screen: toggles, three equal buttons, 'Development preview only', stray tagline.
8. V1-11 Menu: 'New in v3', 'New · proposed', 'Not built yet', letter icons, heading hidden under nav.
9. V1-14 Parent Home: cards inside cards, duplicate update and signal cards, tabs that are not tabs.
10. V1-13 Parent Fees: raw upi:// text; and V1-18 fee invoice with UUID and a Remind button that cannot work.

## What I could not judge
- Only static PNGs at 390x844 (and two 1280 captures): no animation, loading time, scroll behaviour, focus order, keyboard, screen reader, real touch sizes (I judged by eye; QA-DEF-6395 has measurements).
- Colour contrast was judged by eye, not measured; V1-03 and error-colour findings should be confirmed with an axe/contrast tool.
- I did not see the approved prototypes side by side, so 'inconsistent with prototype' is not asserted; V1-30 (V4 vs V4+ look) is inconsistency inside the app only.
- Extreme amounts (Rs 9,99,99,999) come from boundary tests, so number-layout comments assume normal amounts also need review.
- Not viewed: Q70 e-series and Q69 x-series in full (about 100 images were skipped as near-duplicates of those listed), Q73 J8 persona screens beyond two, and desktop layouts beyond two shots.
- I did not run the app and did not check whether defects marked NEW are already fixed on the latest build.
