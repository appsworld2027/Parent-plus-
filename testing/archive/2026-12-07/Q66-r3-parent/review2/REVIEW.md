# Q66-review2: adversarial review of the Q66 parent lane

Verdict: PARTIAL. No false PASS found; one evidence defect (QA-DEF-5601); live adversarial probes could not run.

## Method
Read-only SQL on parentplus-dev (SELECT only, scoped to the lane academy a65e5b17 and to function definitions); opened 10 lane screenshots; read lane scripts; checked CSV format, commit scope and secrets.

## Why no live probes
From about 00:30 UTC the app's sign-up and sign-in calls from headless Chromium abort after about 16 s ("This request could not finish", ERR_ABORTED), also with an explicit proxy. curl to /auth/v1/token answers in 0.3 to 6 s. No account was created, no data was written. Not a lane fault; the other reviewer saw the same.

## What I confirmed and how
- Parent fee isolation (FIX-2001): list_parent_fee_invoices is SECURITY DEFINER, requires auth.uid(), and returns only invoices whose student has an active parent_coach_links row for that parent and owns_family(family). EXECUTE is granted to authenticated and service_role only. In the lane data: 3 invoices; Ria's is balance 0 with exactly one claim (confirmed); Kiara's open invoice has no active link so no parent can list it; Aarav's has one.
- Double tap: claim_fee_paid is idempotent on request_id and returns the existing open claim; once balance is 0 it raises "Nothing is due". So the stale Pay button (QA-DEF-6602) cannot create a second claim; the risk is a parent paying twice outside the app. S3 is right and it is not a duplicate of QA-DEF-2008 (coach side).
- Time boundary (FIX-2103): the finished class is 05:00 IST = 23:30 UTC the day before; the screenshot shows "Tue, 8 Dec - 05:00 - held", so local rendering is proven at the date boundary.
- FIX-502, FIX-509, FIX-6101, FIX-409, QA-DEF-504 screenshots and logs agree with the lane text.

## Not confirmed
- QA-DEF-5601: the screenshot is the coach Connect-this-parent page with a leftover QA overlay, and no axe output for it is in logs/. Recommend status UNVERIFIED (keep as Still open in the register only after recapture).
- FIX-2205 aria-checked values: only in script output, not stored; the other reviewer re-executed it.

## Minor
FIX-5901 screenshot 03 shows the same-name warning, not the quoted refusal sentence. FIX-2001 evidence cell uses abbreviated file names.
