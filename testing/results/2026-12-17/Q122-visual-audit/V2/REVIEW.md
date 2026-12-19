# Q122 V2 visual audit (designer and first-time-user review)

Images viewed with the Read tool: 129 PNG files (of 177 in the eight folders). Findings: 44 (S2 = 11, S3 = 31, S4 = 2), in FINDINGS.csv.

## What the founder reported, and what the screenshots show
- The sign-in and create-account error is real and is the most repeated screen in the evidence (about 20 screenshots). After a failed sign-in or sign-up the user sees the same text three times: a white popup, a red box inside the form, and a reference id (PP-xxxxxx-1). Sign-up failure also drops the user on "Welcome back". The fresh sign-in screen (before any tap) shows NO error in the screenshots (Q77-J8-00-360, -390, -1280): the error appears after submit. So I could not confirm an error "before the user did anything"; I can confirm the error appears for correct credentials when the backend is slow or fails (QA-ENV-01, 504s), and that the wording and layout are bad.
- Other UI "messed up": confirmed. Biggest groups are duplicated messages, internal wording on live screens, blank or stuck screens, contradicting numbers, and a clipped desktop frame.

## The 10 worst screens, ranked
1. Sign-in / Create account failure (Q82 NF20, Q77 00c-20s): three copies of a blame message with an id (V2-01).
2. Post update tab (Q110 6307, Q114 EXP-tab--Post): blank dark page with one greyed button; stuck under "Please wait for the save to finish" (V2-13, V2-14).
3. Onboarding "Your academy, your way" (Q114 ONB-01, Q110 u15 no-subject): one long form, popup error covers the form, red text far away (V2-11).
4. Coach invoice detail (Q110 6316): Paid, balance 0, "fixed at Rs 1,000" but Rs 600 received, uuid ledger reference (V2-20).
5. Public page dead ends (Q72 G08-360, G09, G12): bare text box, no title or Try again (V2-37).
6. Menu (Q74 setup--menu, Q75 coach-menu): "New in v3", "proposed", "Not built yet", letter icons, clipped chevrons (V2-08).
7. Parent after saving a child (Q114 PAR--home): still asks "Add my first child", greyed space switch with odd helper text (V2-25).
8. Parent Today signals (Q110 6318): the same class card repeated with four buttons each (V2-22).
9. First-run Coach Today (Q74 setup--today2): warning, hero, four cards, three "No data" tiles (V2-09).
10. Desktop width sign-in and guest page (Q77 00-1280, Q72 G08-1280): dark frame cut off, white band below, button clipped (V2-04).

Close behind: invitation code shown as 64 hex characters (V2-29), raw upi:// text (V2-21), simulator showing 99999 but calculating with 40 (V2-18).

## Already filed vs new
Most items match existing QA-DEF ids (see already_filed_as). New ones: V2-02 (wrong password gets the connection message, only if not caused by the outage), V2-03, V2-04, V2-43, V2-44. The earlier lanes logged the facts but at S3/S4 and described them as behaviour; several of them are S2 from a user's view (V2-01, V2-13, V2-14, V2-37).

## What I could not judge
- Only still PNGs at about 360 to 390 px wide (plus a few 1024/1280): no motion, no scroll behaviour, no real touch target measurement, no keyboard or screen reader use. Tap-target sizes are estimates by eye.
- Contrast: I judged by eye; no measured ratios. Pink-on-dark error text and grey disabled buttons look low but are unmeasured.
- Many shots show only the top or one scrolled slice, so a section's full layout was not seen.
- I cannot tell which error screens are caused by the hosted backend failing (504 per QA-ENV-01) and which by app logic; the wrong-password screen (V2-02) may be an outage artefact.
- Dates in screenshots are test data; Hindi screens, the parent Receipts tab after payment, admin and staff role screens beyond the few viewed, and 48 of the 177 PNGs were not opened. I did not run the app, so I did not check whether anything was fixed since the screenshots were taken (builds differ: 0.14.0 local and hosted preview).
- Visual comparison with the approved prototypes was not done (not requested).
