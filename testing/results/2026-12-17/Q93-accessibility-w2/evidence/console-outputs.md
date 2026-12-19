# Console outputs quoted by RESULTS.csv (copied from the run, 17 Dec 2026, build cfd8cd03)
Scripts are in ../scripts. Backend answered slowly under shared load; sign-in retries are recorded in LANE_REPORT.md.

## k1.js attendance radios (1024)
focus DIV|radio|QA Q93 Arjun: present|chk=false ; after Space true ; after Enter true ; after ArrowRight focus unchanged (still "present") ; Tab moves to "late" (separate tab stop); 12 radios = 12 tab stops for 3 children.

## k2.js / k3.js tab order
Sign-in: Sign up as a Coach, Sign up as a Parent, Email address, Password, Show password, Sign in, Create an account, Forgot password? (outline solid 2px; first two links outline auto 1px). Enter in password submits. No skip link.
Today (loaded after 12 s): 3 items need you, Menu, 3 KPI buttons, Speak feedback, Families, Date, Start, End, Where or what, Add to My Week, 3 children need feedback, 1 class needs attendance, Follow-up title, due date, Add follow-up, Batch, Announcement, Post, I cannot teach today, Open classes, Refresh Parent requests, Write feedback, Create a batch, Schedule a class, Create batch and scan students, 5 tabs = 32 stops, then BODY.

## k4.js checkbox and tab keys (page editor, 1024)
Online classes checkbox: start false, Space -> false, Enter -> true, Space -> true. Tab "Schedule" focus + Space -> Schedule opens. Tab "Students" + Enter opens; ArrowRight leaves focus on Students.

## ca5.js parent approval by keyboard (1024)
checkbox checked after Space: false; next Tab focus: "Reject Parent connection for QA Q93 Meera"; Enter -> RPC review_parent_connection_request 200; status "Rejected. Nothing became visible."; focus after: BODY.

## k5.js Cancel class panel (1024)
focus after open: BODY; role=dialog present: false; Tab goes Reason input, Confirm cancel class, Keep class, then out to the class list; Escape: panel text still present.

## pa7.js parent Connect dialog (1024)
focus after open: Close Parent form; Tab: select, Add a different child, code, Close, select ...; Escape closes; focus returns to "Connect a coach".

## m1.js reduced motion
no-preference and reduce: Today 0 animations; Schedule while loading 1 infinite animation 750 ms (spinner) in both; matchMedia reduce true only in the reduce run.

## of1.js / of2.js offline and toast
Sign-in toast gone about 3.5 s after sign-in. Toast ancestors: BUTTON < 5 DIV with no role or aria-live. Offline: banner role=status polite "You are offline. Saved data may be out of date. Changes are refused or kept as drafts."; Refresh fees offline shows an error toast with "Reference: PP-0UM0RS-2"; online refresh recovers.

## r2.js Make it yours load times
visit 1: 17226 ms to content (blank until then); visit 2: 1550 ms; visit 3: 2043 ms. Responses include 404 /rest/v1/rpc/list_pending_changes on visit 2.

## h2.js Hindi
Hindi pressed true; "Language saved." status; Devanagari characters on style screen 305, on Today 0; html lang "en".

## pa1.js parent at root sign-in
Signing in as qa-q93-parent at / shows "MAKE YOURSELF AT HOME / Your academy, your way ... Create my workspace" with a small "Parent space" link.

## pe4/pe5/pe6 page editor
Empty share: RPC publish_coach_page 400 {"code":"23514","message":"Fill in about, age group and area before sharing"} shown as "Your page was not changed. Try again."; link name containing learner tokens ("qa-q93-art") triggers "Do not name children on anything parents or the public see." under Link name while the button says "Fix the fields marked above before saving" (twice). With a clean link name publish returns 200 and "Your page is shared. Anyone with the link can read it."; focus after Save draft and Share: BODY.

## f2/f3/f5 fees
Fee start date earlier than today: "A new fee starts today or later." Fee Rs 0: invoices screen "0 invoices ... Everyone enrolled already has an invoice". After Rs 1,500 from 2026-12-17: Dec shows 3 invoices Rs 4,500; created; list shows Overdue (due 10 Dec). A first attempt on the Jan month ended in "Resolve pending fee save ... Retry this exact request" (known QA-DEF-6323 hang family).
