import csv
L='/home/claude/qa-q24/testing/2026-12-06/Q18-B2'; S='testing/2026-12-06/Q18-B2/screenshots/'
U,V,C,A,PR,T='Usability and flow','Visual and prototype parity','Content and wording','Accessibility','Performance and reliability','Trust, privacy and safety'
R=[
('core-academy-onboarding-X-001','Coach sign-up',[
 (U,'"Show password" is a full-width text button below the fields; the standard pattern is an eye icon inside the field.','Move show/hide into an eye icon inside each password field.','Low','Small'),
 (V,'Sign-up says "Create your owner account"; prototype v4 entry is warmer and shows no role tabs above the card.','Align heading and the tab strip with the v4 entry screen.','Low','Small'),
 (C,'"Verify your email before setting up your academy" is shown although email confirmation is off until launch (DEBT-21); the coach goes straight in.','Hide the verify sentence while confirmation is off.','Medium','Small'),
 (A,'Errors appear twice (toast and inline) with identical text; screen readers announce both.','Keep the inline error and drop or de-duplicate the toast.','Low','Small'),
 (PR,'Sign-up took 8.1 s to reach the workspace form; two sign-ins (of ~25) failed with "This request could not finish" (PP-6SCLMH-1, PP-PB6NMB-1) then worked on retry.','Retry the token call once automatically and log the failure cause.','Medium','Medium'),
 (T,'no issue found: double click sent one signup request; password rule enforced client-side before any call.','','Low','Small')],'Q24-SU--02-short-mismatch'),
('core-academy-onboarding-X-002','Workspace setup (academy onboarding)',[
 (U,'A 130-character academy name is accepted and silently cut to 100; the coach is not told.','Cap the field at 100 with a counter or refuse with a message.','Medium','Small'),
 (V,'Header after setup reads " · Owner" with no coach name (prototype shows the name).','Show the saved display name before the role.','Medium','Small'),
 (C,'"You can add students and batches in the next module" uses internal word "module".','Say "next" or "on the next screen".','Low','Small'),
 (A,'no issue found: fields have labels, error is text not colour only.','','Low','Small'),
 (PR,'"Signed in · Opening your workspace" toast stays over the header after the workspace opens (same as QA-DEF-1102).','Auto-dismiss the toast once Today renders.','Low','Small'),
 (T,'Currency and timezone are fixed to INR/Asia-Kolkata with no way to change here.','Offer a change link or say where to change it later.','Low','Small')],'Q24-ONB--02-long-name'),
('quick-start-safety-card-X-001','Today: Quick start card',[
 (U,'Start time is a free-text "24-hour" field; an empty time gives a time error before the name error so fixing order is confusing.','Use a time picker defaulted to the next hour; validate top to bottom.','Medium','Small'),
 (V,'Built copy "Three answers, about a minute" and "Create my class" match v4; v4 also offers "Use sample register photo instead" which is missing.','Add the register-photo alternative link as in v4 quick view.','Low','Medium'),
 (C,'Duplicate first names (two "Ria") are created without the warning v4 promises.','Show "Two children share a name; they are kept separate" before create.','Medium','Small'),
 (A,'Children textarea label "Children names" differs from visible text "First names, one per line".','Make the accessible name match the visible label.','Low','Small'),
 (PR,'Create took ~10 s on the real backend with 5 sequential calls; two tabs create duplicates.','Make creation one server call keyed by an idempotency id per coach.','High','Medium'),
 (T,'no issue found: each write carried only the coach academy id; nobody pre-marked present.','','Low','Small')],'Q24-QS--11-two-tabs-tab1'),
('coach-spotlight-X-001','Owner menu (☰)',[
 (U,'Menu mixes "Not built yet" entries (All coach journeys, Waitlist and seats, Activity history) with working ones.','Hide or group unbuilt entries under "Coming soon".','Medium','Small'),
 (V,'QA-DEF-902 re-check: "My Class Page" now opens its own view (fixed); it still has a "Back to listing" button.','Rename to "Back" or return to the menu.','Low','Small'),
 (C,'Section label "New in v3 · proposed" is internal release language.','Remove version labels from coach-facing menus.','Low','Small'),
 (A,'Single-letter avatar circles (F, W, A…) are read as text before each item.','Mark the letter badges as decorative.','Low','Small'),
 (PR,'no issue found: menu opens instantly, no network calls.','','Low','Small'),
 (T,'no issue found.','','Low','Small')],'Q24-MENU--01-open'),
('provider-profile-verification-X-001','Provider profile and verification',[
 (U,'Phone accepts only 10 bare digits; "+91 90000 00024" and "90000 00024" are refused.','Strip spaces and an optional +91 before validating.','Medium','Small'),
 (V,'Status chip "Not submitted / Pending review" matches PV contract; v4 profile also lists area, subjects, ages, delivery (CP2.3) which are absent.','Add the v4 fields or record the scope decision.','Medium','Medium'),
 (C,'Attached files show as "Photo ID:  | name" with a dangling colon.','Render "Photo ID: fictional-id.png (attached)".','Low','Small'),
 (A,'File buttons give no feedback while uploading.','Show a busy state and announce "attached".','Low','Small'),
 (PR,'First open showed "Loading your profile…" for over 5 s once.','Show a skeleton and time out with retry.','Low','Small'),
 (T,'A text file named .png is accepted as a photo ID (type taken from the browser, not the content).','Check file signature before upload.','High','Small')],'Q24-PV--05-bad-file'),
('provider-listing-publish-X-001','Provider listing',[
 (U,'Unverified coach sees "Get verified first" with a link to Profile and a separate "Open coach page for parents"; two similar destinations confuse.','Explain listing vs class page in one line.','Low','Small'),
 (V,'no issue found against LP-01 copy.','','Low','Small'),
 (C,'no issue found.','','Low','Small'),
 (A,'no issue found: buttons labelled.','','Low','Small'),
 (PR,'no issue found.','','Low','Small'),
 (T,'no issue found: listing blocked until verified.','','Low','Small')],'Q24-MENU--03-Listing'),
('coach-plus-coach-page-X-002','My Class Page (coach editor)',[
 (U,'After verification and sharing, the top banner still says sharing needs a checked profile and the card says "Off until you share it." under "Shared by link".','Swap banner and helper text by state.','Medium','Small'),
 (V,'v4 classpage has "Show open seats" and a QR poster; built page has neither.','Add Show open seats and QR (CP4.1-H) or record the gap.','Medium','Medium'),
 (C,'Banner cites "(requirement 1.3-F2)" to the coach.','Remove requirement ids from user copy.','Medium','Small'),
 (A,'Save confirmation "Draft saved" is plain text with no live region.','Announce save results politely.','Low','Small'),
 (PR,'no issue found: saves 200 in <1 s; double click safe.','','Low','Small'),
 (T,'no issue found: flat no., phones incl. Devanagari digits, URL, email and roster names refused; markup shown literally.','','Low','Small')],'Q24-CP--verified-31-after-share'),
('coach-plus-trial-waitlist-X-001','Public coach page (visitor, signed out)',[
 (U,'Visitor cannot pick a batch, give the child age or join a waitlist (v4 visitor view has all three).','Add batch choice, age and Join the waitlist.','High','Medium'),
 (V,'Page has no header, logo or footer; looks unfinished at 1280x800.','Add a simple branded header and centred card.','Medium','Small'),
 (C,'Confirmation "The coach will contact you on the number you gave" is good; note hint says "do not add emails or links" but phone numbers are also refused.','Say "emails, links or phone numbers".','Low','Small'),
 (A,'no issue found: inputs labelled; error text shown inline.','','Low','Small'),
 (PR,'Page took 6.5 s to show on mobile size (whole app bundle loads for a one-card page).','Serve a lightweight public page.','Medium','Large'),
 (T,'Same parent can resubmit identical requests; no rate limit on the anonymous form.','De-duplicate by phone+name per day and rate-limit by token.','Medium','Small')],'Q24-VIS--mob-15-promise-note'),
('trial-requests-X-001','Trials inbox (page requests)',[
 (U,'Page requests can only be called, messaged or marked seen; turning one into a batch trial means retyping it in Students.','Add "Add to a batch as a trial request" on each item.','High','Medium'),
 (V,'v4 trials list shows status pills Requested/Proposed/…; inbox shows only "New".','Use the same status set.','Medium','Medium'),
 (C,'no issue found.','','Low','Small'),
 (A,'Three buttons per row named "Call X / Reply on WhatsApp to X / Mark X as seen" repeat for duplicate names; ambiguous for screen readers.','Include time or phone suffix in labels.','Low','Small'),
 (PR,'no issue found.','','Low','Small'),
 (T,'A note promising medals ("Guarantee she will win gold") passes through; ORACLE-MISSING whether visitor notes get promise screening.','Decide; if yes reuse the v4 PROMISE rule.','Low','Small')],'Q24-TR--01-trials-inbox'),
('trial-requests-X-002','Batch detail: Trial requests',[
 (U,'Blank proposed time gives no message (button does nothing).','Show "Enter a day and time".','Low','Small'),
 (V,'"Accept (holds a place)" in v4 is "Accept X" here; pill "N places left" missing.','Add seats-left pill and v4 button copy.','Medium','Small'),
 (C,'"No phone number saved, so no WhatsApp reply." shown when a 10-digit number is saved without +91.','Say "Add the country code to reply on WhatsApp".','Medium','Small'),
 (A,'Each request repeats 5-7 buttons; long tab order.','Group actions in a menu per request.','Low','Medium'),
 (PR,'After an expired proposal the list first shows it as Proposed with Accept; losing tab keeps stale rows; roster not refreshed after enrol.','Reload list after sweep and after every refusal/enrol.','Medium','Small'),
 (T,'Enrol of the child holding the last seat is refused with a misleading reason.','Exclude the request\'s own hold from the seat count; show the real reason.','High','Small')],'Q24-TR--42-enrol-blank-Ishita'),
('coach-w4-business-SC-015','Batch detail: Venue and rent',[
 (U,'no issue found: 44/45 warn, 46 silent, past date explained, invalid date refused, clear works.','','Low','Small'),
 (V,'Pill text appears as plain text, not a coloured pill as in v4.','Style as a warning pill.','Low','Small'),
 (C,'no issue found.','','Low','Small'),
 (A,'Date field is free text "YYYY-MM-DD".','Use a date picker.','Low','Small'),
 (PR,'no issue found.','','Low','Small'),
 (T,'no issue found: "Private to you" stated.','','Low','Small')],'Q24-S36--01-44d'),
('coach-w4-business-SC-028','Waitlist and seats',[
 (U,'Screen says "Not built yet" though batch trial cards already have Waitlist buttons.','Point to the batch waitlist or build the view.','Medium','Medium'),
 (V,'v4 waitlist view (oldest first, one Offer seat) is absent.','Build per S-12.','Medium','Medium'),
 (C,'"This part of Coach Plus V3 is planned" uses version jargon.','Say "Coming soon".','Low','Small'),
 (A,'no issue found.','','Low','Small'),
 (PR,'no issue found.','','Low','Small'),
 (T,'no issue found.','','Low','Small')],'Q24-MENU--03-Waitlist-and-seats'),
]
rows=[]; first={}
for tid,screen,items,ev in R:
    for cat,rem,sug,imp,eff in items:
        rows.append(dict(test_id=tid,screen=screen,remark_category=cat,remark=rem,suggestion=sug,impact=imp,effort=eff,remark_evidence=S+ev+'.png',remark_by='Claude Code Q24'))
        if not rem.startswith('no issue') and tid not in first: first[tid]=rows[-1]
with open(L+'/REMARKS.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
# remark columns on results rows
res=list(csv.DictReader(open(L+'/results.csv'))); cols=list(res[0].keys())
for r in res:
    if r['test_id'] in first:
        x=first[r['test_id']]
        for k in ('remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by'): r[k]=x[k]
with open(L+'/results.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=cols); w.writeheader(); w.writerows(res)
import os
for r in rows: assert os.path.exists('/home/claude/qa-q24/'+r['remark_evidence']), r['remark_evidence']
print(len(rows),'remarks;',len(first),'pack rows with remarks')
