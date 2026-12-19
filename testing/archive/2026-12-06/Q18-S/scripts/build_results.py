# Builds Q28 results.csv (full pack columns, owner=Q28 rows only) and updates those rows in testing/test-pack/scenarios.csv in place.
import csv, io, re, sys
ROOT='/home/claude/qa-q28/'; LANE='testing/2026-12-06/Q18-S/'
own={x['test_id'] for x in csv.DictReader(open(ROOT+'testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv')) if x['owner']=='Q28'}
EV=LANE+'evidence/'; SS=LANE+'screenshots/'
ENV='Preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa (commit 605aba0f) + parentplus-dev via app public client (supabase-js, publishable key); headless Chrome 390x844'
COMMIT='605aba0f8dd605a63aef99edbc566c8ca751b9f1'; DATE='2026-12-06'
ANON=f'{EV}probe-anon.json; {EV}tables-all-actors.json; {SS}login-signout-change-password-S46--after-signout.png'
CROSS=f'{EV}probe-signed.json; {EV}tables-all-actors.json; {EV}snapshot-diff.txt; {SS}login-academy-isolation-Q7-001--ownerY-Students.png'
NR_COACHROLE='NOT RUN: needs a Coach/Admin staff role (grant_staff_role) in academy X; lane created owner, assistant and parents only within the time box.'
NR_CONTENT='NOT RUN: feature-content privacy rule that needs the feature screen flow (draft text, template, card or notice wording); not exercised in the security lane time box. Isolation layer for this feature PASSED (see cross-academy probe).'
NR_VERIFY='BLOCKED: coach page content can only be saved/shared by a Verified coach; save_coach_page returned "Get verified first" and verification is admin-only (decide_provider_profile/list_provider_review_queue: "Admins only"); no admin test account available to the lane.'
R={}
def put(ids,st,act,ev,issue=''):
  for i in ids if isinstance(ids,(list,tuple)) else [ids]: R[i]=(st,act,ev,issue)
P_ANON=('PASS','Signed out (publishable key only): all 79 exposed tables refused (permission denied), 152 of 153 allow-listed RPCs refused with permission errors; only get_shared_coach_page answers (null for unknown token). Storage download/sign/upload of academy X photo refused. In the UI, sign-out clears sessionStorage/localStorage and returns to sign-in; refresh token revoked (auth-probe.json).',ANON)
P_CROSS=('PASS','Owner of academy Y, unlinked parent E and assistant of X (other batch scope) tried to read/update/delete/insert X rows (direct table writes on batches, students, academies, class_sessions, safety notes, links, family rows) and called all 153 allow-listed RPCs with X ids: every call refused ("Not available", "Class unavailable", "Invoice unavailable", RLS/permission denied) or returned empty; 0 rows from X in 80 tables; X photo not downloadable/signable/removable. Owner X snapshot before/after: only self-made and parent-D own-link changes (snapshot-diff.txt). UI as owner Y shows only academy Y.',CROSS)
P_ONLY=('PASS','Every exposed table (80) and every read RPC checked as owner Y, parent E (unlinked), parent D (linked to Ria only) and assistant: each sees only its own academy or family; no X child name, phone, note or id for Y/E; parent D sees only Ria (not Aarav/Mira, no safety note, no coach note); UI isolation confirmed for owner Y and parents.',CROSS+f'; {EV}ui-roles.json')
for row in csv.DictReader(open(ROOT+'testing/test-pack/scenarios.csv',newline='')):
  i=row['test_id']
  if i not in own: continue
  e=row['expected_result']; st=row['steps']
  if e.startswith('Sign-in is required'): put(i,*P_ANON)
  elif e.startswith('Refused; nothing revealed'):
    if 'parent not linked' in st: put(i,'PASS','Unlinked parent E (and parent-only accounts on coach addresses): all coach RPCs refused, 0 rows of academy X in 80 tables; opening /coach as parent E shows only an empty "set up your workspace" screen, no X data.',CROSS+f'; {SS}coach-plus-class-share-X-009--parentE-coach-url.png')
    else: put(i,*P_CROSS)
  elif e.startswith('Only records of the signed-in'): put(i,*P_ONLY)
  elif e.startswith('No screen or response reveals'):
    if 'signup' in i: put(i,'FAIL','Sign-up with an already registered email shows "This request could not finish. Check your connection and try again." while a new email opens the workspace; the auth API answers "User already registered". Existence of an account is revealed and the message is misleading.',f'{SS}login-signup-password-rules-X-023--existing-email.png; {EV}auth-probe.json; {EV}ui-enum.json','QA-DEF-2801')
    elif 'recovery' in i: put(i,'NOT RUN','NOT RUN: recovery e-mail for an existing fictional .test address fails at the mail sender ("Email address ... is invalid") while an unknown address returns ok, so the comparison is confounded by undeliverable test mail; needs a deliverable fictional mailbox.',f'{EV}auth-probe.json')
    else: put(i,'PASS','Sign-in with a wrong password shows the same "Check your email and password, then try again." for an existing and an unknown email; API returns the same 400 invalid_credentials for both. (Sign-up path reveals existence: QA-DEF-2801, tracked on the sign-up row.)',f'{SS}login-signin-verification-X-022--wrong-existing.png; {SS}login-signin-verification-X-022--wrong-missing.png; {EV}ui-enum.json')
  elif e.startswith('Rate limited with'): put(i,'FAIL','50 wrong-password sign-ins on one fictional account from one client within about a minute: every attempt 400 invalid_credentials, no 429 and no retry message; the UI after 50 attempts still shows the ordinary message, and the right password still works. No rate limiting observed.',f'{EV}auth-probe.json; {EV}ui-enum.json; {SS}login-signin-verification-X-023--after-50-wrong.png','QA-DEF-2802')
  elif e.startswith('No password in URLs'): put(i,'PASS','No token or password in any navigated URL (sign-in, sign-up, sign-out); session kept in sessionStorage only; a JWT with an altered subject is refused (401 PGRST301); refresh token refused after sign-out. Open-redirect of email links not tested (no deliverable mailbox).',f'{EV}ui-roles.json; {EV}auth-probe.json')
  elif e.startswith('Only the intended family receives it'):
    if i.startswith('class-announcements'): put(i,'PASS','Owner X sent a batch announcement: recipients 1 (linked parent D); D sees only batch name and the body; unlinked parent E and owner Y receive nothing; preview shows counts only (children/connected/unconnected).',f'{EV}notices-probe.json')
    elif i.startswith('cancel-reason'): put(i,'PASS','After cancel_class with a reason, linked parent D sees only academy, batch, time and status "cancelled" for own child; no other child, note or id of another family; parent E sees nothing for D\'s child.',f'{EV}notices-probe.json')
    else: put(i,'NOT RUN',NR_CONTENT,'')
  elif e.startswith('No script runs'): put(i,'NOT RUN','NOT RUN: probe strings were not typed into this feature\'s own fields. Related evidence: student and guardian names with <img onerror>, <script> and <svg onload> render as inert text on owner X screens (no dialog, no script flag), and probe strings sent by other actors were refused.',f'{SS}coach-plus-class-share-X-006--xss-student-name.png; {EV}ui-roles.json')
  elif e.startswith('Text is stored and shown'):
    if i in ('venue-reschedule-history-Q7-001','safety-indicator-Q7-001'): put(i,'PASS','Oversized input refused ("Too long" venue note / "Note is too long" safety note, 20,000 chars); cross-academy calls refused for other owner, parent and assistant; flags expose ids only.',f'{EV}misc-probe.json; {EV}probe-signed.json')
    else: put(i,'NOT RUN','NOT RUN: plain-text and oversize checks not typed into this feature\'s fields; the cross-academy part PASSED (all RPCs refused for owner Y, parent E, assistant).',f'{EV}probe-signed.json')
S={ # specific rows
 'attendance-correction-SC-006':P_CROSS,'attendance-correction-X-030':P_CROSS,'checkins-reports-settings-SC-018':P_CROSS,'followups-SC-008':P_CROSS,'makeup-classes-SC-009':P_CROSS,'pilot-polish-HD-006':P_CROSS,'pilot-polish-VT-012':P_CROSS,'support-cases-SC-008':P_CROSS,'venue-reschedule-history-SC-004':P_CROSS,'trial-requests-X-039':P_CROSS,'coach-plus-class-share-SC-054':P_CROSS,'M2-41-SC-050':P_CROSS,'coach-plus-week-fees-unwell-X-066':P_CROSS,
 'staff-roles-ST-007':('PASS','grant_staff_role, revoke_staff_role, list_staff, grant_assistant, revoke_assistant, list_assistants, create/list/revoke assistant invite: all "Not available" for owner Y, parent E, parent D, assistant and anon.',f'{EV}probe-signed.json; {EV}probe-anon.json'),
 'staff-roles-ST-006':('PASS','Assistant of X: 0 rows in all 80 tables (fees, messages, students, cases), every owner function refused (fees, staff, closure, safety card, roster import); UI shows only "mark attendance for Q28 X Evening Chess" and Sign out.',f'{EV}tables-all-actors.json; {EV}probe-signed.json; {SS}staff-roles-ST-006--signed-in.png'),
 'staff-roles-ST-024':('PASS','Other owner, parents, invitee and anon cannot create/list/revoke invites ("Not available"); academy_assistant_invites not readable; the table stores token_hash only (schema metadata) and list_assistant_invites returns no token.',f'{EV}probe-signed.json; {EV}notices-probe.json'),
 'safety-indicator-SI-03':('PASS','student_safety_flags as the assistant returns only the student id ["1c41aa40-…"], no note text.',f'{EV}probe-signed.json'),
 'core-feedback-observations-X-032':('PASS','Linked parent D: observations, observation_versions, parent_feedback_feed return 0 rows; the coach draft note on Ria is not visible by API or on Parent screens.',f'{EV}tables-all-actors.json; {SS}core-feedback-observations-X-033--signed-in.png'),
 'core-roster-scan-X-039':('PASS','Signed out: import_roster_scan refused (permission denied for function).',f'{EV}probe-anon.json'),
 'pilot-polish-VT-014':('PASS','Among visitor functions anon can execute only submit_visitor_request (bad token returns false); mark_visitor_request_seen refused. Anon-executable SECURITY DEFINER functions overall: get_shared_coach_page, submit_visitor_request and the trigger function unshare_page_on_unverify (not callable as RPC).',f'{EV}probe-anon.json; {EV}misc-probe.json; {EV}supabase-security-advisors.json'),
 'trial-requests-CP4.2-P':('PASS','submit_visitor_request with a token of no shared page returns false; nothing accepted.',f'{EV}misc-probe.json'),
 'web-push-X-027':('PASS','save_push_subscription with http://169.254.169.254/…, https://127.0.0.1:5432/x and a non-push host: each refused "Unsupported push service".',f'{EV}misc-probe.json'),
 'coach-w3-money-SC-026':('PASS','academy_payment_settings columns: academy_id, upi_vpa, payee_name, updated_by, updated_at; no card, account, IFSC, CVV or bank column.',f'{EV}snapshot-X-after.json'),
 'coach-w3-money-SC-019':('PASS','add_fee_followup by owner Y, parent E and assistant: "Not available"; anon refused.',f'{EV}probe-signed.json'),
 'coach-plus-coach-page-CP-02':('PASS','save_coach_page by an unverified coach refused "Get verified first"; page status off, token null.',f'{EV}probe-signed.json'),
 'coach-plus-coach-page-CP-08':('PASS','Public read get_shared_coach_page for an unknown token and an injection string returns null (same plain answer).',f'{EV}misc-probe.json'),
 'coach-plus-coach-page-X-054':('PASS','Unknown, malformed and injection tokens all return the same null; no hint whether a page exists. Another coach\'s real token not available (no page can be shared without verification).',f'{EV}misc-probe.json'),
 'coach-plus-coach-page-CP-11':('PASS','Owner Y cannot read or change another coach page: page functions act only on the caller; the one function taking a user id (decide_provider_profile) is admin-only ("Admins only") for coaches, parents, assistant and anon.',f'{EV}probe-signed.json; {EV}misc-probe.json'),
 'coach-plus-coach-page-X-059':('PASS','Parent-only account: get_my_coach_page returns its own empty draft (status off), no coach data; /coach shows an empty set-up screen.',f'{EV}probe-signed.json; {SS}coach-plus-class-share-X-009--parentE-coach-url.png'),
 'coach-plus-class-share-SC-055':('PASS','Linked parent D sees no observations, taps or kit data (0 rows; Parent Home/Explore show nothing from the coach kit).',f'{EV}tables-all-actors.json; {SS}core-feedback-observations-X-033--signed-in.png'),
 'coach-plus-class-share-SC-056':('PASS','After sign-out the session storage is empty and the app shows the sign-in screen; signed-out API calls refused.',f'{SS}login-signout-change-password-S46--after-signout.png; {EV}ui-signout-asst.json'),
 'coach-plus-trial-waitlist-X-035':('NOT RUN','NOT RUN: 100 rapid submissions is a load test; the brief forbids load tests against the hosted backend.',''),
 'coach-plus-coach-page-X-049':('NOT RUN','NOT RUN (partial evidence): server refuses with "Get verified first" (CP-02 PASS); the UI link to Profile was not checked.',f'{EV}probe-signed.json'),
 'excused-attendance-SC-007':('NOT RUN','NOT RUN: needs an excused mark on a real class plus the parent screen; not exercised in the lane time box.',''),
 'coach-plus-week-fees-unwell-X-052':('NOT APPLICABLE','NOT APPLICABLE: one academy per tutor (founder decision 3-4 Dec 2026); a coach cannot belong to two academies as owner.',''),
 'venue-reschedule-history-SC-007':('NOT RUN','NOT RUN: direct insert/update/delete on class_reschedules not attempted; reads by other actors return 0 rows.',f'{EV}tables-all-actors.json'),
 'staff-roles-ST-008':('NOT RUN','NOT RUN: assistant_class_roster returned "Outside the attendance window" for the only class (tomorrow); roster columns not observed.',f'{EV}probe-signed.json'),
 'staff-roles-ST-032':('NOT RUN','NOT RUN: needs a class inside the attendance window with saved attendance; not set up in the time box.',''),
 'core-class-media-X-033':('NOT RUN','NOT RUN: class media with consent not uploaded in this run; storage isolation for coach photos PASSED.',f'{EV}probe-signed.json'),
 'core-class-media-X-034':('NOT RUN','NOT RUN: no class media URL produced in this run; coach-photo objects of X cannot be downloaded or signed by other actors or anon (PASS evidence in probe files).',f'{EV}probe-signed.json'),
 'core-class-media-X-035':('NOT RUN','NOT RUN: consent withdrawal after sharing not exercised.',''),
 'core-shell-diagnostics-X-016':('NOT RUN','NOT RUN: diagnostics export not opened in this run.',''),
 'cancel-reason-X-032':('NOT RUN','NOT RUN (partial): the in-app parent view after cancellation shows only batch, time and status, no child names; the coach-shared family notice text was not generated.',f'{EV}notices-probe.json'),
 'coach-w3-money-SC-022':('NOT RUN','NOT RUN: direct edit/delete of an issued invoice not attempted by the owner.',''),
}
for k,v in S.items(): put(k,*v)
for k in ['coach-plus-coach-page-CP-04','coach-plus-coach-page-CP-05','coach-plus-coach-page-CP-07','coach-plus-coach-page-CP-10','coach-plus-coach-page-CP-04b','coach-plus-coach-page-CP-05b','coach-plus-coach-page-CP-04d','coach-plus-coach-page-X-047','coach-plus-coach-page-X-048','coach-plus-coach-page-X-050','coach-plus-coach-page-X-051','coach-plus-coach-page-X-052','coach-plus-coach-page-X-053','coach-plus-coach-page-CP-07-V2','coach-plus-coach-page-X-047-V2']: put(k,'BLOCKED',NR_VERIFY,f'{EV}probe-signed.json; {EV}misc-probe.json')
for k in ['academy-reports-CP13.2-P','child-card-CP9.1-P','coach-needs-you-CP7.1-P','leave-one-batch-CP12.5-P','coach-plus-coach-page-CP8.2-P','coach-plus-week-fees-unwell-CP10.3-P','coach-plus-week-fees-unwell-CP10.5-P','quick-start-safety-card-CP2.2-P','coach-plus-week-fees-unwell-CP6.1-P']: put(k,'NOT RUN',NR_COACHROLE,'')
rows=[]; lines=open(ROOT+'testing/test-pack/scenarios.csv',newline='',encoding='utf-8').read()
reader=csv.reader(io.StringIO(lines,newline='')); header=next(reader)
# raw-preserving rewrite: re-split file into records keeping original text for untouched rows
src=io.StringIO(lines,newline=''); first=src.readline(); out=[first]; recs=[]
buf=''
for ln in src:
  buf+=ln
  try:
    parsed=list(csv.reader(io.StringIO(buf,newline='')))
  except Exception: continue
  if len(parsed)==1 and len(parsed[0])==len(header): recs.append((buf,parsed[0])); buf=''
assert buf=='', 'unparsed tail'
H={h:n for n,h in enumerate(header)}; missing=[]; res=[]
REM={}
import os
if os.path.exists(ROOT+LANE+'REMARKS.csv'):
  for m in csv.DictReader(open(ROOT+LANE+'REMARKS.csv')):
    if m['test_id'] not in REM and m['remark']!='no issue found': REM[m['test_id']]=m
for raw,vals in recs:
  i=vals[H['test_id']]
  if i in own:
    st,act,ev,iss=R.get(i,('NOT RUN','NOT RUN: not reached in the lane time box (feature-specific privacy content check).','',''))
    if i not in R: missing.append(i)
    vals[H['tester_status']]=st; vals[H['actual_result']]=act; vals[H['tester_evidence']]=ev; vals[H['issue_id']]=iss; vals[H['environment']]=ENV; vals[H['commit_sha']]=COMMIT; vals[H['date']]=DATE
    if i in REM:
      m=REM[i]
      for k in ['remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']: vals[H[k]]=m[k]
    s=io.StringIO(); csv.writer(s,lineterminator='\n').writerow(vals); out.append(s.getvalue()); res.append(vals)
  else: out.append(raw)
open(ROOT+'testing/test-pack/scenarios.csv','w',newline='',encoding='utf-8').write(''.join(out))
with open(ROOT+LANE+'results.csv','w',newline='',encoding='utf-8') as f:
  w=csv.writer(f,lineterminator='\n'); w.writerow(header); w.writerows(res)
from collections import Counter; print(len(res),Counter(r[H['tester_status']] for r in res)); print('default NOT RUN:',len(missing)); print(missing)
