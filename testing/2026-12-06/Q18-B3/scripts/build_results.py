# Builds Q25 results.csv and updates only owner=Q25 rows in testing/test-pack/scenarios.csv (other rows byte-identical).
import csv, re, io, json
L='testing/2026-12-06/Q18-B3'; SS=L+'/screenshots/'
SHA='605aba0f8dd605a63aef99edbc566c8ca751b9f1'; DATE='2026-12-06'
PREV='Vercel preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa + parentplus-dev, headless Chrome 390x844 (1280x800 for menu), real backend'
VIT='Browserless vitest at product code = 605aba0f (unit/PGlite + component configs), run 6 Dec in /home/claude/qa-q25'
ids={x['test_id'] for x in csv.DictReader(open('testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv')) if x['owner']=='Q25'}
passed=set()
for f in ['unit.json','component.json']:
  for t in json.load(open(f'{L}/vitest/{f}'))['testResults']:
    if t['status']=='passed': passed.add(re.sub(r'^.*?/qa-q25/','',t['name']))
M={}  # manual results: id -> (status, actual, evidence, issue, env)
def m(i,s,a,e,iss='',env=PREV): M[i]=(s,a,e,iss,env)
m('account-export-closure-V4-S-45','FAIL','Export downloaded one JSON file with only this academy (single academy_id in every table, counts students 3, batches 1); closure request: confirm step, double tap sent one request_account_closure, cancel and re-request work, nothing deleted (students still exported afterwards). But the stored state is shown as "Closure requested." and there is no "Received · awaiting verification" state or verification step; first export attempt showed "The export could not be built" (1 of 3). Unverified-owner case not reachable (sign-up auto-confirms, DEBT-21).',SS+'account-export-closure-V4-S-45--05-state-after-request.png; '+SS+'account-export-closure-V4-S-45--07-after-rerequest-double-tap.png; '+L+'/export-q25-fictional-clay-studio-export-2026-12-06.json','QA-DEF-2501; QA-DEF-2508')
m('support-cases-V4-S-43','PASS','Typed "Ria Test could not save. Her mother Meera Sen called aarav@x.com on 9876543210. Key sb_secret_… failed." Prepare report showed read-only preview "[name] could not save. Her mother Meera Sen called [email] on [number]. Key [token] failed." with "(Check it yourself: other personal details may remain.)"; no network request before Share; Share said "Report ready to share. Nothing was stored." "Meera Sen" stays because no such contact exists in this academy (contract scrubs names known to the app).',SS+'support-cases-V4-S-43--02-preview.png; '+SS+'support-cases-V4-S-43--03-after-share.png')
m('safety-notes-V4-S-44','PASS','Urgent safety case "Child was hurt at pick-up": real alert sent, "Case SC-8A7B85 opened.", listed first as "Urgent · safety: Child was hurt at pick-up", header "Not an emergency service. In immediate danger, call 112.". Failed-alert branch (fixture: RPC response rewritten to alert=failed after the real save, because the real alert succeeded) shows "Case saved. The alert to the case owner failed. Call them now. In immediate danger, call 112." with "Send alert again". Empty summary refused.',SS+'safety-notes-V4-S-44--04-after-add-urgent.png; '+SS+'safety-notes-V4-S-44--05-alert-failed-callnow.png; '+SS+'safety-notes-V4-S-44--00-empty-refused.png','',PREV+'; failure branch via route fixture (stated reason)')
R=SS+'coach-v3-menu-toast-Q25-owner-390--'
m('coach-v3-menu-toast-SC-007','PASS','Owner menu root: Families, Workshops, then "New in v3" (8 rows, journeys and waitlist tagged Not built yet), then Menu (Reports … Activity history). No console errors.',R+'00-menu-root.png')
m('coach-v3-menu-toast-SC-008','PASS','Profile and verification -> Provider profile; Listing -> Provider listing; Batches -> Students tab; Updates -> Post tab.',R+'row-Profile-and-verification.png; '+R+'row-Listing.png; '+R+'row-Batches.png; '+R+'row-Updates.png')
m('coach-v3-menu-toast-SC-009','NOT RUN','Reports, Staff and roles, Trials and My Week pages open (screenshots); the "Go back returns to Menu" half was not exercised in this time box.',R+'row-Reports.png; '+R+'row-Staff-and-roles.png; '+R+'row-Trials.png; '+R+'row-My-Week.png')
m('coach-v3-menu-toast-SC-010','PASS','All coach journeys, Waitlist and seats, Activity history open "Not built yet … Nothing here is saved or sent." with "Back to the menu".',R+'row-All-coach-journeys.png; '+R+'row-Waitlist-and-seats.png; '+R+'row-Activity-history.png')
m('coach-v3-menu-toast-SC-011','PASS','Support and safety shows Connection status, Report a problem diagnostics, Development checks and "Typography · Bricolage Grotesque · OFL 1.1".',R+'row-Support-and-safety.png')
m('coach-v3-menu-toast-SC-012','PASS','Settings and account shows Your account, Coach space / Parent space, Settings, Sign out, Your holidays.',R+'row-Settings-and-account.png')
m('coach-v3-menu-toast-SC-013','PASS','After every sign-in (about 20 in this run, 390 and 1280) no "Signed in · Opening your workspace" toast remained over the header; QA-DEF-1102 not seen.',R+'00-menu-root.png; '+SS+'coach-v3-menu-toast-Q25-owner-1280--row-My-Teaching-Path.png')
m('coach-v3-menu-toast-Q7-003','PASS','Assistant role (qa-q25 assistant) gets only the assistant page: assigned batch attendance and Sign out, no menu, fees, messages or cases; after the owner removed the assistant, the same account sees only the empty "Set up your workspace" page.',SS+'staff-roles-V4-S-40--10-assistant-home.png; '+SS+'staff-roles-V4-S-40--17-assistant-after-removal.png')
m('coach-v3-menu-toast-Q7-010','FAIL','QA-DEF-902/302 re-check: "My Teaching Path" and "Child cards" still open the Students tab, "Packs, terms, camps" still opens Fees (v4: V.paths, V.cards, V.feetypes), at 390x844 and 1280x800. "My Class Page" is now its own view (fixed). "Quick start" opens Today instead of v4 V.quick.',R+'row-My-Teaching-Path.png; '+R+'row-Child-cards.png; '+R+'row-Packs-terms-camps.png; '+R+'row-My-Class-Page.png; '+SS+'coach-v3-menu-toast-Q25-owner-1280--row-Child-cards.png','QA-DEF-902; QA-DEF-302; QA-DEF-2506')
m('coach-v3-menu-toast-Q7-009','FAIL','Wording: Settings page reached from "Settings and account" offers "Back to support"; problem report header reads "Build: 0.14.0+local" on the hosted preview.',SS+'account-export-closure-Q25--01-settings-inner.png; '+SS+'support-cases-V4-S-43--02-preview.png','QA-DEF-2510; QA-DEF-2511')

m('support-cases-SC-001-V2','FAIL','Case added with category and urgency, but the app offers categories fee, attendance, safety, conduct, other; the expected (v4 prototype V.casenew) set is Safeguarding concern, Parent complaint, Technical, Account.',SS+'safety-notes-V4-S-44--03-before-add-urgent.png','QA-DEF-2513')
m('support-cases-CP14.1-F','PASS','Failed urgent alert: "Case saved. The alert to the case owner failed. Call them now. In immediate danger, call 112." plus "Send alert again" (route fixture on the alert result; the case itself was saved on parentplus-dev).',SS+'safety-notes-V4-S-44--05-alert-failed-callnow.png','',PREV+'; route fixture for the alert result')
m('support-cases-SC-005-V2','PASS','Problem report preview replaces email, phone number, sb_secret token and the known child name with [email], [number], [token], [name]; nothing sent before Share.',SS+'support-cases-V4-S-43--02-preview.png')
m('support-cases-Q7-007','FAIL','After opening urgent cases, Today shows "Urgent case SC-… needs you"; after both cases were closed (No action needed) Today still shows both notices in a new session.',SS+'attendance-patterns-V4-S-37--05-after-reload.png; '+SS+'support-cases-Q25-cleanup--01-closed.png','QA-DEF-2504')
m('child-card-CP9.1-H','FAIL','Menu "Child cards" opens the Students tab; there is no month list of child cards (v4 V.cards: one row per child, most observations first, Ready to check / Little to show). The per-child card exists on each student page.',R+'row-Child-cards.png','QA-DEF-902')
pack=list(csv.reader(open('testing/test-pack/scenarios.csv',newline='')))
H=pack[0]; ix={h:i for i,h in enumerate(H)}
out=[];c={}
for row in pack[1:]:
  tid=row[ix['test_id']]
  if tid not in ids: continue
  ev=row[ix['prior_evidence']]; tt=row[ix['test_type']]
  fs=re.findall(r'(?:tests|testing)/[\w./-]+\.test\.tsx?',ev)
  ui=re.search(r'Browser|E2E|Manual|Preview|Hosted|Real WhatsApp|Playwright|Smoke|Independent review|Database \(hosted\)',tt)
  if tid in M: s,a,e,iss,env=M[tid]
  elif fs and all(f in passed for f in fs) and not re.findall(r'e2e/',ev) and not ui:
    s,a,e,iss,env='PASS','Browserless evidence executed now: '+', '.join(fs)+' all passed (unit 474/474, component 142/142).',L+'/vitest/unit.json; '+L+'/vitest/component.json','',VIT
  elif fs and not ui:
    s,a,e,iss,env='NOT RUN','Evidence mixes vitest and Playwright e2e ('+ev[:120]+'); the e2e part was not run against the preview in this lane.','','',''
  elif ui:
    s,a,e,iss,env='NOT RUN','Hosted/browser row not executed in the Q25 time box (about 2 h for 490 rows); priority went to V4 S-27/28/37/40/43/44/45 and the menu re-check. Feature screen reviewed where reached (REMARKS.csv).','','',''
  else:
    s,a,e,iss,env='NOT RUN','No executable evidence named for this row and no hands-on journey for it fitted the Q25 time box; generic Q7 row needs feature-specific steps.','','',''
  row[ix['tester_status']]=s; row[ix['actual_result']]=a; row[ix['tester_evidence']]=e; row[ix['issue_id']]=iss
  row[ix['environment']]=env; row[ix['commit_sha']]=SHA; row[ix['date']]=DATE
  c[s]=c.get(s,0)+1; out.append(row)
# remarks on matching rows
REM={'coach-v3-menu-toast-Q7-010':('Visual and prototype parity','Three New in v3 entries land on general tabs, so the coach meets a Students or Fees screen with no heading for what they tapped.','Give My Teaching Path, Child cards and Packs, terms, camps their own v4 views (V.paths, V.cards, V.feetypes).','High','Medium',R+'row-Child-cards.png'),
 'support-cases-V4-S-43':('Trust, privacy and safety','A parent name not stored in the app (Meera Sen) passes into the shared report; only the generic note warns.','Highlight words that look like names (capitalised pairs) in the preview so the coach notices them before sharing.','Medium','Small',SS+'support-cases-V4-S-43--02-preview.png'),
 'safety-notes-V4-S-44':('Usability and flow','After all cases are closed the red "alert failed … Call them now" banner stays on the page, and Today still shows "Urgent case … needs you".','Clear the banner and the Today notices when the case is closed or the alert is resent.','Medium','Small',SS+'support-cases-Q25-cleanup--01-closed.png'),
 'account-export-closure-V4-S-45':('Content and wording','"Closure requested." does not tell the owner what happens next or that verification is pending.','Use the v4 pill "Received · awaiting verification" and one line on the next step.','Medium','Small',SS+'account-export-closure-V4-S-45--05-state-after-request.png')}
for row in out:
  r=REM.get(row[ix['test_id']])
  if r:
    for k,v in zip(['remark_category','remark','suggestion','impact','effort','remark_evidence'],r): row[ix[k]]=v
    row[ix['remark_by']]='Claude Code Q25'
w=csv.writer(open(L+'/results.csv','w',newline='')); w.writerow(H); w.writerows(out)
byid={r[ix['test_id']]:r for r in out}
new=[pack[0]]+[byid.get(r[ix['test_id']],r) for r in pack[1:]]
buf=io.StringIO(); csv.writer(buf,lineterminator='\r\n' if open('testing/test-pack/scenarios.csv','rb').read().count(b'\r\n')>0 else '\n').writerows(new)
open('testing/test-pack/scenarios.csv','w',newline='').write(buf.getvalue())
print(c, len(out))
