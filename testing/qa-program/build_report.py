#!/usr/bin/env python3
"""DEPRECATED as the QA report: use scripts/qa_report.py (AGENTS.md A15). This builds only the defect/fix companion workbook.
Build testing/qa-program/QA_PROGRAM_REPORT.xlsx from the lane CSVs under testing/results/2026-12-*/.
Usage: python3 testing/qa-program/build_report.py   (run from the repo root)"""
import csv, glob, os, collections
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

FIX = {  # proposed fixes for the W1a defects (QA triage proposals; build team decides)
 'QA-DEF-6307': 'Read the per-coach flag in FeedbackStudioMount / ReportPreviewStudio / VisitorForm via personalisedSpaceEnabled({env, prefs}) instead of prefs:null. Guard: component test that a coach with prefs.space=true sees the studio with no env flag.',
 'QA-DEF-6308': 'Serve /c/<slug> for guests independent of a per-coach prefs read (flag cannot be read for a signed-out guest): decide guest page gating by the published page, not the coach flag. Guard: e2e guest opens /c/<slug> signed out.',
 'QA-DEF-6323': 'Raise a custom SQLSTATE (e.g. 22023 or P0001) instead of 40001 in create_fee_invoice / confirm_upi_claim so PostgREST does not retry; map it client-side to the message. Guard: DB test that the error returns in <2 s.',
 'QA-DEF-6324': 'voice-retention: require the cron secret header (as coach-reminders does) or service role JWT; return 401 otherwise. Guard: Edge Function test for anon/parent/coach = 401.',
 'QA-DEF-6328': 'Add an RLS WITH CHECK / trigger on coach_persona that rejects direct changes to prefs.space and prefs.seededSpace; only coach_persona_save may set allowed keys.',
 'QA-DEF-6314': 'Cap the monthly fee (for example 10,00,000 rupees) with a clear message; allow same-day correction of a wrongly typed fee.',
 'QA-DEF-6322': 'In finish_class_media validate magic bytes against the declared type; serve with X-Content-Type-Options: nosniff and Content-Disposition.',
 'QA-DEF-6331': 'Platform setting: shorten access-token lifetime or check session validity on write RPCs. Record as accepted residual risk if not changed.',
 'QA-DEF-6332': 'Normalise child and coach names: strip zero-width and bidi-override characters (NFKC) and detect look-alike duplicates.',
 'QA-DEF-6342': 'Enable Supabase auth rate limits / CAPTCHA for sign-in; re-verify after the sandbox-IP caveat.',
 'QA-DEF-6315': 'Parent Receipts tab: list receipts for confirmed payments, or hide the tab and fix the empty-state copy.',
 'QA-DEF-6316': 'Receipt: add balance after payment; remove the duplicate View receipt button.',
 'QA-DEF-6317': 'Parent Fees block: show invoice total, paid and remaining.',
 'QA-DEF-6325': 'Reject new_fee_paise = 0 in set_fee_plan unless the product owner confirms a free plan.',
 'QA-DEF-6329': 'Enforce batch capacity in add_batch_students (same check as the trial path).',
}
def rows(path):
    with open(path, newline='', encoding='utf-8', errors='replace') as f:
        return list(csv.DictReader(f))
wb = Workbook()
hdr = PatternFill('solid', fgColor='1F3A5F'); white = Font(color='FFFFFF', bold=True)
col = {'PASS':'C6EFCE','FAIL':'FFC7CE','BLOCKED':'FFEB9C','NOT RUN':'D9D9D9','NOT APPLICABLE':'DDEBF7'}
def sheet(name, cols, data, widths=None, statuscol=None):
    ws = wb.create_sheet(name)
    ws.append(cols)
    for c in ws[1]: c.fill = hdr; c.font = white
    for r in data:
        ws.append([('' if r.get(c) is None else str(r.get(c))[:32000]) for c in cols])
    for i, c in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(i)].width = (widths or {}).get(c, 22)
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
        if statuscol:
            v = row[cols.index(statuscol)].value
            if v in col: row[cols.index(statuscol)].fill = PatternFill('solid', fgColor=col[v])
    return ws
wb.remove(wb.active)
allres = []; lanes = collections.OrderedDict()
for p in sorted(glob.glob('testing/results/2026-12-*/Q*/RESULTS.csv')):
    lane = os.path.basename(os.path.dirname(p)); day = p.split('/')[1]
    for r in rows(p):
        r['lane'] = lane; r['day'] = day; allres.append(r)
        lanes.setdefault(lane, collections.Counter())[(r.get('status') or '').strip().upper()] += 1
defs = []
for p in sorted(glob.glob('testing/results/2026-12-*/Q*triage*/DEFECTS*.csv')):
    for r in rows(p):
        r['proposed_fix'] = FIX.get(r['defect_id'], r.get('proposed_fix', '')); defs.append(r)
drafts = []
for p in sorted(glob.glob('testing/results/2026-12-1[7-9]/Q*/DEFECT_DRAFTS.csv')) + sorted(glob.glob('testing/results/2026-12-[2-3]*/Q*/DEFECT_DRAFTS.csv')):
    lane = os.path.basename(os.path.dirname(p))
    for r in rows(p):
        r['lane'] = lane; drafts.append(r)
ws = wb.create_sheet('Summary')
ws.append(['Parent Plus whole-product QA (V4 and V4+): rolling report']); ws['A1'].font = Font(bold=True, size=14)
ws.append(['Statuses are lane and verifier results from the sheets below; this is not a readiness claim.'])
ws.append([])
ws.append(['Lane', 'Rows', 'PASS', 'FAIL', 'BLOCKED', 'NOT RUN', 'NOT APPLICABLE'])
for c in ws[4]: c.fill = hdr; c.font = white
for lane, c in lanes.items():
    ws.append([lane, sum(c.values()), c['PASS'], c['FAIL'], c['BLOCKED'], c['NOT RUN'], c['NOT APPLICABLE']])
tot = collections.Counter()
for c in lanes.values(): tot.update(c)
ws.append(['TOTAL', sum(tot.values()), tot['PASS'], tot['FAIL'], tot['BLOCKED'], tot['NOT RUN'], tot['NOT APPLICABLE']])
ws.append([])
sev = collections.Counter((d.get('severity'), d.get('status')) for d in defs)
ws.append(['Filed defects (triaged) by severity and status'])
for k, v in sorted(sev.items(), key=lambda x: str(x)): ws.append([f'{k[0]} {k[1]}', v])
ws.append(['Untriaged drafts: ' + str(len(drafts)) + ' (merged into the triaged sheet)'])
ws.column_dimensions['A'].width = 48
dcols = ['defect_id','title','severity','priority_for_P125','status','verifier_verdict','user_impact','owner_module','repro','expected_before_run','actual','proposed_fix','suggested_test','evidence','found_by','privacy_or_money_impact','build_sha','duplicate_of','severity_justification']
sheet('Defects (triaged)', dcols, defs, {'user_impact':40,'suggested_test':40,'title':50,'repro':50,'actual':50,'expected_before_run':40,'proposed_fix':55,'evidence':40})
rt = []
for p in sorted(glob.glob('testing/results/2026-12-*/Q*triage*/RETEST_STATUS.csv')):
    rt += rows(p)
if rt:
    sheet('Retest of earlier defects', list(rt[0].keys()), rt, {k:30 for k in rt[0].keys()})
vis = []
for p in sorted(glob.glob('testing/results/2026-12-*/Q122-visual-audit/V*/FINDINGS.csv')):
    rev = p.split('/')[-2]
    for r in rows(p):
        r['reviewer'] = rev; vis.append(r)
if vis:
    sheet('Visual and experience audit', ['reviewer','finding_id','severity','screen','persona','what_is_wrong','why_it_matters_to_user','screenshot_path','already_filed_as','proposed_fix','suggested_check'], vis, {'screen':28,'what_is_wrong':60,'why_it_matters_to_user':40,'proposed_fix':55,'screenshot_path':35})
rcols = ['day','lane','row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha']
sheet('All results', rcols, allres, {'expected_before_run':45,'steps':45,'actual':45,'reason_if_not_pass':35,'evidence':35}, 'status')
bad = [r for r in allres if (r.get('status') or '').upper() in ('FAIL','BLOCKED')]
sheet('Fails and blocked', rcols, bad, {'expected_before_run':45,'steps':45,'actual':45,'reason_if_not_pass':35,'evidence':35}, 'status')
os.makedirs('testing/qa-program', exist_ok=True)
wb.save('testing/qa-program/QA_PROGRAM_REPORT.xlsx')
print('rows', len(allres), 'defects', len(defs), 'drafts', len(drafts))
