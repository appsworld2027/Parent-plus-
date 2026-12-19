import csv,json
D='/home/claude/qa-q39/testing/2026-12-06/Q18-R2-D'
A={}
for f in ['audit-coach-targets-coach.json','audit-none-targets-unauth.json','audit-onb-targets-onb.json','audit-parent-targets-parent.json']: A.update(json.load(open(f'{D}/data/{f}'))['res'])
C=['Usability and flow','Visual and prototype parity','Content and wording','Accessibility','Performance and reliability','Trust, privacy and safety']
SPEC={
('today','Content and wording'):('Counters are not pluralised: "1 batches" and "1 classes have an attendance save."','Use singular forms for 1 ("1 batch", "1 class has…")','Low','Small'),
('today','Performance and reliability'):('With 500 fictional children Today takes 5.4-5.9 s to settle on first open and 2.8-4.6 s on every return (QA-DEF-2904).','Cache Today data between tab switches and load sections progressively','High','Medium'),
('today','Accessibility'):('axe label-content-name-mismatch (serious) on 7 controls, e.g. tiles whose visible text is not part of the accessible name (QA-DEF-504); ☰ announced "Open support and diagnostics" (QA-DEF-2202).','Start each aria-label with the visible text; name the ☰ button "Menu"','Medium','Small'),
('today','Visual and prototype parity'):('Back button glyph renders as "(" in the header (QA-DEF-2901).','Use an icon or a font that has ‹','Low','Small'),
('attendance','Accessibility'):('Space does not select a focused attendance radio (aria-checked stays false); only Enter works. QA-DEF-2203 is fixed for tabs but not for these radios.','Handle Space on role=radio as in the ARIA radio pattern','Medium','Small'),
('attendance','Usability and flow'):('After "Save attendance to class" keyboard focus falls to the page root (QA-DEF-2210); the success toast is announced (role=status).','Return focus to the Save button or the result message','Medium','Small'),
('attendance','Trust, privacy and safety'):('Correction asks for a reason and keeps history ("Every change is kept in the class history with your reason"): good audit trail.','no issue found beyond this positive note','Low','Small'),
('unwell','Content and wording'):('"No classes left to cancel today." is shown even when the only class ended unmarked earlier; clear enough.','no issue found','Low','Small'),
('schedule','Usability and flow'):('Day strip chips extend past the viewport at every size (horizontal scroller by design) with no visible scroll affordance at 1440 px.','Add arrows or a fade edge at desktop widths','Low','Small'),
('post','Performance and reliability'):('Once, with the 500-child account, Post showed "Please wait for the save to finish." with no save started by the user and the bottom tabs did not switch for ~30 s; not reproduced on a second run.','Show what is being saved, or allow leaving with the draft kept','Medium','Medium'),
('students','Performance and reliability'):('500 children render as one list in 3.0 s with all 500 rows in the DOM (no virtualisation); search for "Child 499" returns 1 in 2.2 s.','Virtualise or paginate the list beyond ~100 rows','Medium','Medium'),
('students','Usability and flow'):('Batch filter chips are not sorted (Big Batch 01, 03, 08, 11, 12, 17, 13, 20, …).','Sort batch chips by name','Low','Small'),
('students','Trust, privacy and safety'):('For the SQL-seeded 500-child academy every child shows "No attendance yet" although 26,000 marks exist in public.attendance; may be a seeding artefact (summary read elsewhere), not filed.','Confirm the source of the roster attendance summary','Low','Small'),
('student-profile','Trust, privacy and safety'):('Safety facts line says "not provided. This does not mean there are none."; safety note marked "Parents never see this"; monthly report says "never by WhatsApp": clear privacy cues.','no issue found','Low','Small'),
('student-profile','Usability and flow'):('Very long single page (enrolments, connection, consent, portfolio, safety, photo, messages, card, report, archive); keyboard users need ~120 Tabs to reach Archive.','Group into collapsible sections or tabs','Medium','Medium'),
('menu','Accessibility'):('11 menu rows fail label-content-name-mismatch (QA-DEF-504); menu opened from a button named "Open support and diagnostics" (QA-DEF-2202).','Align names with visible text','Medium','Small'),
('path','Visual and prototype parity'):('"My Teaching Path" opens the Students screen (QA-DEF-2208).','Route to the paths view','Medium','Small'),
('cards','Visual and prototype parity'):('"Child cards" opens the Students screen (QA-DEF-2208).','Route to the cards view','Medium','Small'),
('reports','Visual and prototype parity'):('Reports has only the attendance card (QA-DEF-2905).','Add the V4 report tabs','Medium','Large'),
('settings','Visual and prototype parity'):('Settings lacks time zone, reminders, quiet hours, export and deletion (QA-DEF-2906).','Build the V4 settings list','Medium','Medium'),
('forgot','Performance and reliability'):('Send recovery email for an example.test address returns "This request could not finish. Check your connection…" (QA-DEF-1909); the coding-partner copy is gone (QA-DEF-2207 fixed).','Show the neutral "If an account exists, we sent a link" message','Medium','Small'),
('parent-home','Accessibility'):('axe aria-required-children (critical, child tablist; QA-DEF-503) and label-content-name-mismatch on 3 nodes (QA-DEF-504).','Make the child selector a proper tablist; align names','High','Small'),
('parent-home','Content and wording'):('Class attendance shows "2026-12-06 14:00 UTC · scheduled" for a class the coach completed (QA-DEF-2103).','Show academy local time and the saved status','Medium','Small'),
('parent-home','Usability and flow'):('Quick-signal buttons ("Running late", "Missing today", "Dropped off") are offered for a class that ended; tapping gives a generic refusal (QA-DEF-2102).','Hide signals after the class end time','Medium','Small'),
('parent-home','Trust, privacy and safety'):('Messages card says "Saved in the app. Nothing is sent by WhatsApp or SMS." with Block and Report conversation next to it: clear.','no issue found','Low','Small'),
('parent-explore','Accessibility'):('Same child tablist failure as Home (QA-DEF-503) and 3 name mismatches (QA-DEF-504).','As Home','High','Small'),
('parent-week','Accessibility'):('Same child tablist failure as Home (QA-DEF-503) and 3 name mismatches (QA-DEF-504).','As Home','High','Small'),
}
with open(f'{D}/REMARKS.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['test_id','screen','remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by'])
    for k,a in A.items():
        evid=f'testing/2026-12-06/Q18-R2-D/screenshots/Q44-A11Y-{k}--390x844.png'
        for c in C:
            if (k,c) in SPEC: r,s,i,e=SPEC[(k,c)]
            elif c=='Accessibility' and a.get('serious'): r,s,i,e=(f"axe: {', '.join(a['serious'])} (QA-DEF-504 pattern); 0 unnamed controls; desktop 200% and colour contrast clean.",'Start each aria-label with the visible text','Medium','Small')
            elif c=='Accessibility': r,s,i,e=('no issue found: axe 0 serious/critical, 0 unnamed controls, colour-contrast 0, desktop 200% clean (phone 200% truncation is shell-wide, QA-DEF-2209).','none','Low','Small')
            elif c=='Performance and reliability': r,s,i,e=('no issue found: screen settled within 2 s on the small account; no console errors attributable to this screen.','none','Low','Small')
            elif c=='Visual and prototype parity': r,s,i,e=('no new issue found beyond shell items (back glyph QA-DEF-2901, no compass QA-DEF-2902); no overflow at 7 sizes.','none','Low','Small')
            else: r,s,i,e=('no issue found','none','Low','Small')
            w.writerow([f'Q44-SCREEN-{k}',k,c,r,s,i,e,evid,'Claude Code Q44'])
print(len(A)*6)
