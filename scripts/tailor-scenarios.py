#!/usr/bin/env python3
"""Tailors the generic cross-cutting NOT RUN rows (input '—') of features that have no PASS row yet.
Adds concrete fictional sample data and the automated specs to run alongside. Never changes status. Idempotent.
Usage: python3 scripts/tailor-scenarios.py   then python3 scripts/scenario-workbook.py <slug> ..."""
import csv, glob, os, sys
T = {  # slug: (where to open, fictional sample data, automated specs that cover part of it)
'core-academy-onboarding': ('Sign up, then create the academy', 'Coach Fictional Meera, academy "Fictional Clay Studio", timezone Asia/Kolkata, INR', 'e2e/foundation.spec.ts, e2e/workspace-entry.spec.ts, tests/workspace-foundation.test.ts'),
'core-class-media': ('Class media upload on a class', 'class "Fictional Clay Class", photo test.jpg (200 KB) with parent consent ON, then OFF', 'tests/class-media.test.ts, e2e/classes.spec.ts'),
'core-classes-attendance': ('Schedule, then attendance for a class', 'class "Fictional Clay Class" 16:30, children Fictional Aarav, Fictional Bela, Fictional Ria; mark Aarav present, Bela absent', 'e2e/classes.spec.ts, e2e/class-lifecycle.spec.ts, tests/classes.test.ts, tests/workspace-attendance.test.ts'),
'core-feedback-observations': ('Feedback and observations for a child', 'child Fictional Aarav, note "Rolled a smooth ball today", then edit and send to the parent after review', 'e2e/feedback.spec.ts, e2e/observations.spec.ts, e2e/parent-feedback.spec.ts, tests/feedback-journey.test.ts, tests/observations.test.ts'),
'core-fees': ('Fees tab', 'invoice for Fictional Aarav, month 2026-11, due 2026-11-10, amount 1500; payment 500 then 1000', 'e2e/fees.spec.ts, tests/fees.test.ts, tests/fees-database.test.ts'),
'core-parent-identity': ('Parent website sign-in and linking', 'parent Fictional Parent Raj (raj@example.test) linking to Fictional Aarav; second academy coach tries to read the link', 'e2e/parent-identity.spec.ts, e2e/parent-connections.spec.ts, tests/parent-identity-database.test.ts'),
'core-parent-workspace': ('Parent website home for one child', 'parent linked to Fictional Aarav with one reviewed feedback note and one fee due', 'e2e/parent-workspace.spec.ts, tests/parent-model.test.ts, tests/parent-database.test.ts'),
'core-profile-photos': ('Student profile photo', 'Fictional Aarav, JPEG 300 KB, then a 12 MB file and a .txt renamed to .jpg', 'tests/photos.test.ts, e2e/roster.spec.ts'),
'core-roster-scan': ('Students, scan a register page', 'photo of a fictional register with Fictional Aarav, Fictional Bela, blurred row, duplicate name', 'e2e/roster-scan.spec.ts, tests/roster-scan-model.test.ts, tests/roster-scan-handler.test.ts, tests/roster-scan-database.test.ts'),
'core-roster': ('Students list and batches', 'batch "Fictional Clay Class" fee 1500; students Fictional Aarav, Fictional Bela, Fictional Ria; one duplicate name', 'e2e/roster.spec.ts, e2e/roster-lifecycle.spec.ts, tests/roster.test.ts, tests/roster-lifecycle.test.ts'),
'core-shell-diagnostics': ('App shell, tabs and diagnostics screen', 'fresh install, offline start, expired session', 'e2e/foundation.spec.ts, tests/diagnostics.test.ts, tests/config.test.ts'),
'core-whatsapp-share': ('Any Share on WhatsApp button (receipt, reminder, class notice)', 'parent phone +910000000001 (fictional), and a child with no phone on file', 'tests/whatsapp.test.ts, tests/class-share.test.ts'),
'login-academy-isolation': ('Two coaches in two academies', 'Coach A (Fictional Clay Studio) and Coach B (Fictional Dance Studio), A\'s child Fictional Aarav', 'tests/login-academy-isolation-database.test.ts, tests/workspace-authorization.test.ts'),
'login-recovery': ('Sign-in screen, Forgot password', 'coach1@example.test (fictional), an unknown address, an expired reset link', 'e2e/auth.spec.ts, tests/auth.test.ts'),
'login-session-stability': ('Signed-in app left open, reload, tab switch', 'session older than 1 hour, two tabs, airplane mode on and off', 'e2e/auth.spec.ts, tests/auth.test.ts'),
'login-signin-verification': ('Sign in with a verified and an unverified email', 'verified coach1@example.test; unverified coach2@example.test (hosted: the verified-email gate applies since 29 Nov)', 'e2e/auth.spec.ts, tests/login-verified-email-candidate.test.ts'),
'login-signout-change-password': ('Account menu: Sign out, Change password', 'old password FictionalOld#2026, new FictionalNew#2026, a 3-character new password', 'e2e/auth.spec.ts, tests/auth.test.ts'),
'login-signup-password-rules': ('Sign up', 'coach3@example.test with passwords: 7 chars, 8 chars, common word, 72+ chars, spaces', 'e2e/auth.spec.ts, tests/auth.test.ts'),
'provider-listing-publish': ('Coach Plus, Listing tab, publish', 'listing "Fictional Clay Modelling", Sample Area, ages 4 to 7, verified coach; then an unverified coach', 'tests/provider-listing-database.test.ts, e2e/coach-page.spec.ts, tests/coach-page.test.ts'),
'provider-profile-verification': ('Coach Plus profile, request verification', 'coach profile "Fictional Meera", fictional ID number placeholder, then a revoke by the owner', 'tests/provider-verification-database.test.ts, e2e/provider-revoke.spec.ts'),
'coach-plus-child-card': ('Students, child profile, monthly report card', 'Fictional Ria, month 2026-11, next focus "Fictional pinch pots"; empty month', 'tests/child-card.test.ts, tests/monthly-report.test.ts, e2e/monthly-report.spec.ts'),
'coach-plus-trial-waitlist': ('Batch, Trial requests', 'Fictional Trial Tara +910000000001, Fictional Trial Ben; waitlist, accept with "Saturday 4 pm", decline', 'tests/trial-requests.test.ts, tests/trial-requests-candidate.test.ts, tests/component/TrialRequestsCard.interact.test.tsx, e2e/trial-requests.spec.ts'),
}
GENERIC = ('Smoke','Functional','Authorization/Security','Database/Integration','Concurrency','Failure/Recovery','UI state','Localization/Time','Performance','Accessibility','Compatibility','Usability','Observability','Regression')
done = 0
for slug, (where, sample, auto) in T.items():
    f = f'docs/product/{slug}/SCENARIOS.csv'
    if not os.path.exists(f): print('missing', f); continue
    rows = list(csv.DictReader(open(f, encoding='utf-8'))); head = list(rows[0].keys()); n = 0
    for r in rows:
        if r['status'] != 'NOT RUN' or r['input'] != '—' or r['test_type'] not in GENERIC: continue
        r['input'] = f'Tailored: open {where}. Sample data: {sample}.'
        r['preconditions'] += f' | Related automated checks (run, record separately): {auto}.'
        n += 1
    with open(f, 'w', encoding='utf-8', newline='') as o:
        w = csv.DictWriter(o, fieldnames=head); w.writeheader(); w.writerows(rows)
    print(slug, 'tailored', n); done += n
print('rows tailored', done)
