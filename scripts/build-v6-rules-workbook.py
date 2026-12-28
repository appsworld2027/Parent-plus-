#!/usr/bin/env python3
"""Writes every Coach Plus V6 rule into one Excel workbook. Reads docs/product/coach-v6 only; run again after each wave to refresh status.
Usage: python3 scripts/build-v6-rules-workbook.py OUT.xlsx"""
import csv, json, re, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.formatting.rule import CellIsRule
from openpyxl.utils import get_column_letter as L
D = Path(__file__).resolve().parent.parent / 'docs/product/coach-v6'
spec, dec, scr = [(D / f).read_text() for f in ('01-PRODUCT-SPEC.md', '05-DECISIONS.md', '03-SCREENS.md')]
trace = {r['id']: r for r in csv.DictReader(open(D / 'TRACE.csv'))}
clean = lambda s: re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', s).replace('`', '').replace('**', '').strip()
def table(text, head):
    rows, on = [], False
    for line in text.split(head, 1)[1].split('\n'):
        if line.startswith('|'): on = True; rows.append([clean(c) for c in line.strip().strip('|').split('|')])
        elif on: break
    return [r for r in rows[2:]]
AREA = {**{n: 'Record and class review' for n in range(75, 90)}, **{n: 'Look and themes' for n in (3, 4, 5, 6, 7, 8, 34, 35, 39, 40, 46, 49, 72, 73)}, **{n: 'Navigation' for n in (1, 2)}, **{n: 'Setup' for n in (9, 10, 11, 13, 14, 36, 37, *range(50, 64), 65)}, **{n: 'Today' for n in (15, 16, 17, 18, 19)},
        **{n: 'Classes' for n in (12, 20, 21, 22, 23, 47)}, **{n: 'Students and feedback' for n in (24, 25, 26, 27)}, **{n: 'Growth' for n in (28, 29, 38)}, **{n: 'Coach page and parents' for n in (30, 31, 32, 64, *range(66, 72), 74)}, 33: 'Every screen', **{n: 'App wording' for n in (41, 42, 43, 44, 45, 48)}}
CHECK = {1: 'Count the tabs on every tab screen: Home, Classes, Students, Feedback. Record stands in the middle and is not a tab', 2: 'Add a waiting item: the red dot appears. Clear it: the dot goes', 3: 'Change the palette: all five places change together', 4: 'Same choice on two phones gives the same picture', 5: 'Switch gender: the list of themes does not change',
 6: 'Automatic search finds no colour value inside a screen file', 7: 'Automatic check: each picture is listed for one activity only', 8: 'Turn on reduced motion: nothing moves, first picture stays', 9: 'Choose a 4th subject: "You can choose up to 3"', 10: 'Each "Other" subject opens its mapped course and theme',
 11: 'Two letters show nothing; a private academy never appears', 12: 'Mon, Wed and Fri at 4 PM shows as one row', 13: 'Give a first week by voice, then one by hand: only the second shows Your week. Follow the screens in order', 14: 'Tap each skip: Today opens and nothing is lost', 15: 'Set the facts for each of the 12 stages: the right Today appears',
 16: 'Count outlined cards in all 12 stages: 0 or 1', 17: 'Watch 3 seconds, tap any part of the band, and cross midnight', 18: 'Miss a week: no negative words or broken-streak message', 19: 'Return after 30 days: the first words say nothing was lost', 20: 'Open a day with no class: exactly one action',
 21: 'Tap, tap again, change day: actions show, hide, clear', 22: 'Tap a class: exactly these four actions', 23: 'Add on Tuesday: Tuesday opens with the class listed', 24: 'Leave a draft unapproved: the parent sees nothing', 25: 'Add two children called Kabir: both kept, a warning shown',
 26: 'Send to a group and to one child: names stay private', 27: 'Say an unclear name: the app asks which child', 28: '9 sessions a week shows 39 a month', 29: 'The label shows; changing the coach\'s numbers changes the result', 30: 'Open the link before publishing and after unpublishing: not visible',
 31: 'Ask something the coach never answered: it goes to the coach', 32: 'Open the page signed out: view, ask and enquire all work', 33: 'Force each of the four states on each screen', 34: 'Screens only read the look; none works it out', 35: 'Change the course: the theme stays', 36: 'No screen asks for a persona; Settings lets the coach correct it',
 37: 'Skip every extra question: the feature still works', 38: 'Dismiss an idea twice: it does not return', 39: 'Sign in on a second phone: same look', 40: 'Read all avatar wording: no likeness claim', 41: 'Automatic search finds no wording, colour or picture path in a screen', 42: 'Automatic check: one live line per place, theme and tone',
 43: 'Send an unknown id to the database: refused', 44: 'No free-text description box on page, poster or brochure', 45: 'Open offline: every screen has words', 46: 'Switch gender: the character changes on every screen and shared item', 47: 'Search the app: the option appears nowhere', 48: 'Publish a change, open the app, undo it', 49: 'Watch the slides: character and real screen in turn',
 50: 'Open each of the three ways: same sheet, same three steps', 51: 'Count the calls to AI: one, after Done, Use this photo or Set up my classes', 52: 'In the check step the words or the photo stand above the classes', 53: 'Edit, remove and add a class without leaving the sheet', 54: 'Leave before Save my classes: the database has no new class', 55: 'After saving and after leaving, search storage, tables and logs: no recording', 56: 'The same search for the photo and the typed text: nothing', 57: 'Save by each of the four ways: one record per class with date, time and way; nothing on screen', 58: 'Say "at 6": the time is marked as a guess. Give no time: the class cannot be saved until one is set', 59: 'Two classes at one time: "Same time as" under each. Save a class that exists: still one', 60: 'Microphone off, camera off, offline, nothing found: each says why and offers another way', 61: 'Try to type a time: the time row opens instead, everywhere', 62: 'Pick a time, tap elsewhere: the row closes, the time stays', 63: 'Add over another class: warning, next free time, Add anyway. Add an exact repeat: blocked', 64: 'Ask Help something unknown: "No answer for that yet"', 65: 'From Make it yours and Library tap Profile, then Skip: the page, then Today', 66: 'Publish with the server refusing, silent and offline: no celebration. Publish for real: it appears, each time', 67: 'Tap each share button: the other app opens and nothing is sent', 68: 'Your page is ready, Your page and the public page show the same page', 69: 'Look at Parent view, enquire there: no new visit, no enquiry', 70: 'Open the link as a parent: no coach bar, no menu', 71: 'Print the QR code, unpublish, publish again: the same code opens the page', 72: 'Make it yours has no text size; the phone’s own large text still enlarges the words', 73: 'At 320, 360, 390 and 430 wide the main button is in sight without scrolling', 74: 'Read every shared message, picture and preview: no child, no phone number',
 75: 'Open every screen with the bar: Record is in the middle and never marked as the open tab', 76: 'Leave at each step before Save: nothing is in the database', 77: 'After a voice review and a video, search database, storage and logs: no sound, no video. After Save the video and photo are gone from the phone too', 78: 'Look for download, share, full screen and casting, also with a long press: none',
 79: 'Watch the network: nothing is sent before the tap on the button that says so', 80: 'Tap the label of a line: the exact words appear', 81: 'Save without touching the ideas: none is saved', 82: 'Two classes: "Too early to see a pattern". Three: the pattern', 83: 'Search every page about a child for a score, a percentage, a rank or "mastered": none', 84: 'Say two children in one sentence: each page shows a classmate, also in the exact words',
 85: 'Ask the database as owner, admin, other coach and parent: My teaching and Recordings are refused', 86: 'Record inside an activity: class and activity are already filled in', 87: 'Two children, no agreement, another name in the caption: each cannot be shared. Take a shared picture back: it is gone for the parent', 88: 'End a class without answering about the aim: the week is not covered', 89: 'Take the note about zero data retention away: the service is not called'}
# V6.6 (10-V6.6-CHANGES.md sections 7 and 8): where the founder meets each line, how it is checked, and what no test on our computers can show.
V66 = {
 'V6-R-01': ('Changed', 'Every screen with the bottom bar', None, 'On a real phone: each tab is easy to hit with the thumb, and the bar is not under the phone’s own bar'),
 'V6-R-75': ('New', 'Every screen with the bottom bar', None, 'On a real phone: Record is easy to hit with the thumb and does not cover anything'),
 'V6-R-76': ('New', 'Record anything; Class review', None, 'Nothing'),
 'V6-R-77': ('New', 'Record anything; Class review; Recordings', None, 'After Save, look in the phone’s gallery and Files: no new video, photo or sound from the app'),
 'V6-R-78': ('New', 'Record anything; Recordings; the parent’s update', None, 'Long press on the picture and the video on a real iPhone and a real Android phone: no menu that saves or shares'),
 'V6-R-79': ('New', 'Record anything: Fill in the notes; Class review: Prepare my review; Share a picture', None, 'Is the sentence at the button clear to a coach before the tap?'),
 'V6-R-80': ('New', 'Class review: check the lines; Saved class review; Student', None, 'With a real voice: are the exact words what was really said?'),
 'V6-R-81': ('New', 'Class review: Next class; Record anything: notes of a video', None, 'Are the ideas useful to a real coach? Only a coach can say'),
 'V6-R-82': ('New', 'Student: Overview; Class history; My teaching', None, 'Nothing'),
 'V6-R-83': ('New', 'Student; Class history; My teaching; messages to parents', None, 'Read a child’s page as a parent would: does anything feel like a mark?'),
 'V6-R-84': ('New', 'Student; messages to parents', None, 'With real speech, names are sometimes written wrongly: does the app ask who is meant?'),
 'V6-R-85': ('New', 'My teaching; Recordings', None, 'Nothing'),
 'V6-R-86': ('New', 'Record anything; Home: Today’s activities', None, 'During a real class: is one tap beside the activity quick enough?'),
 'V6-R-87': ('New', 'Record anything: share the picture; What the parent sees; the parent’s update', None, 'The app cannot see who is in a picture. The coach has to look'),
 'V6-R-88': ('New', 'Class review: Was the aim reached; Roadmap; Class history', None, 'Nothing'),
 'V6-R-89': ('New', 'Record anything: Fill in the notes; Class review', None, 'The setting “zero data retention” in the account of the AI service, by whoever owns the account'),
 'V6-GAP-21': ('Prototype differs', 'Class review; Recordings', 'Save a review, sign in on a second phone: the notes are there, the sound is not', 'The same with two real phones'),
 'V6-GAP-22': ('Prototype differs', 'Student: the exact words behind a line', 'Say two children in one sentence: “a classmate” on each page, the names only in the class review', 'Nothing'),
 'V6-GAP-23': ('Prototype differs', 'Home: Today’s activities; Activity memory; Record anything', 'The activities are those of the class’s own plan or course; no skill that the course does not have', 'Do the skills fit the activity? A qualified coach reads the course'),
 'V6-GAP-24': ('Prototype differs', 'Class', 'Open a class that is over: Review this class, and no Start class', 'Nothing'),
 'V6-GAP-25': ('Prototype differs', 'Feedback: After class', 'Three ended classes without a review: two cards, only the coach’s own, none older than 7 days; two groups with one name show day and time', 'Nothing'),
 'V6-GAP-26': ('Prototype differs', 'Record anything: share the picture', 'As an invited coach: own classes can be recorded and reviewed, and there is no switch to share a picture', 'Nothing'),
 'V6-GAP-27': ('Prototype differs', 'Record anything: choose a file; Recordings', 'Choose a sound file and a PDF: nothing is sent, and both are gone after sign-out', 'With a file from a real phone’s Files app'),
 'V6-GAP-28': ('Prototype differs', 'Record anything; Class review; Settings', 'It is off; its warning stands beside it; in a browser without the service it is not shown', 'On a real iPhone and Android phone: does it write words while the coach talks?'),
 'V6-GAP-29': ('Prototype differs', 'Record anything: Who can be seen', 'Mark one child absent: that child stands last. Take no attendance: all stand in the usual order', 'Nothing'),
 'V6-GAP-30': ('Prototype differs', 'Record anything; Class review; Recordings', 'Move the clock 24 hours and 30 days on: the draft and the kept sound are gone', 'Leave a draft on a real phone overnight and open the app the next evening: it is gone'),
 'V6-GAP-31': ('Prototype differs', 'Home', 'Come back after some days away: Home says how many times parents asked about timings on your page, for example "3 times". Nobody asked: no such line', 'Nothing'),
}
def proof(i): return '\n'.join(p for p in trace[i]['test_paths'].split(';') if p) or 'No test yet'
wb = Workbook(); F = 'Arial'; HF = PatternFill('solid', fgColor='16283A'); thin = Side(style='thin', color='D9E1E8')
def sheet(name, title, note, heads, widths, rows, status=None):
    ws = wb.create_sheet(name); ws.sheet_view.showGridLines = False
    ws['A1'] = title; ws['A1'].font = Font(name=F, size=14, bold=True); ws['A2'] = note; ws['A2'].font = Font(name=F, size=10, color='5A6B7A')
    for i, h in enumerate(heads, 1):
        c = ws.cell(4, i, h); c.font = Font(name=F, size=10, bold=True, color='FFFFFF'); c.fill = HF; c.alignment = Alignment(vertical='center', wrap_text=True); ws.column_dimensions[L(i)].width = widths[i - 1]
    for r, row in enumerate(rows, 5):
        for i, v in enumerate(row, 1):
            c = ws.cell(r, i, v); c.font = Font(name=F, size=10); c.alignment = Alignment(vertical='top', wrap_text=True); c.border = Border(bottom=thin)
        ws.row_dimensions[r].height = 13.5 * max([1] + [sum(-(-max(len(p), 1) // max(int(widths[i] * 1.02), 1)) for p in str(v).split('\n')) for i, v in enumerate(row) if v]) + 5
    ws.freeze_panes = 'B5' if len(heads) < 9 else 'C5'; ws.auto_filter.ref = f'A4:{L(len(heads))}{4 + len(rows)}'; ws.row_dimensions[4].height = 22
    if status:
        rng = f'{status}5:{status}{4 + len(rows)}'
        for v, bg in (('Done', 'C9EFD8'), ('In progress', 'FFE2B8'), ('Blocked', 'F9C9C9'), ('To do', 'E9EDF1')): ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=[f'"{v}"'], fill=PatternFill('solid', bgColor=bg)))
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '4:4'
    return ws
T = lambda i, k: trace[i][k]
show = lambda i: {'Prototype only': 'Not in the app'}.get(T(i, 'status'), T(i, 'status'))
rules = sorted([(m[1], clean(m[2])) for m in re.finditer(r'^\| (V6-R-\d+) \| (.+?) \|$', spec, re.M)], key=lambda x: int(x[0][5:]))
assert len(rules) == len(CHECK) == sum(r['kind'] == 'rule' for r in trace.values()), 'a rule has no check'
R = [(i, AREA[int(i[5:])], t, CHECK[int(i[5:])], T(i, 'wave'), show(i), proof(i)) for i, t in rules]
words = dict(rules)
N = [(i, kind, words.get(i) or T(i, 'item'), where, check or CHECK[int(i[5:])], proof(i), show(i), person if person != 'Nothing' else 'Nothing, the test is enough' if trace[i]['test_paths'] else 'Nothing, once its test is there') for i, (kind, where, check, person) in V66.items()]
assert {i for i in V66 if i.startswith('V6-GAP')} == {r['id'] for r in trace.values() if r['kind'] == 'gap' and r['wave'] == 'V6.6'} and all(i in V66 for i, _ in rules if T(i, 'wave') == 'V6.6'), 'a rule or difference of V6.6 has no line'
screens = []
for b in re.split(r'^### ', scr, flags=re.M)[1:]:
    i, name = re.match(r'(V6-SCR-\d+) · (.+?) \(`', b).groups(); g = lambda k: clean((re.search(rf'\*\*{k}:\*\* (.+)', b) or [0, ''])[1]); does = clean(b.split('\n\n')[1])
    screens.append((i, name, does, g('Reached from'), re.sub(r' · ', '\n', g('On screen, top to bottom')).rstrip('.'), g('Controls'), T(i, 'wave'), show(i)))
assert len(screens) == sum(r['kind'] == 'screen' for r in trace.values())
acts = [(r['id'], r['item'].split(': ', 1)[1], r['item'].split(':')[0], r['wave'], show(r['id'])) for r in trace.values() if r['kind'] == 'action' and r['wave'] != '-']
stages = [(int(a), f, s, w) for a, f, s, w in table(spec, '## 3. The journey')]
wb.remove(wb.active)
S = wb.create_sheet('Start here')
sheet('Rules', 'Coach Plus V6: rules', 'The app must follow every line. The last column names the automatic test; "No test yet" says so plainly.', ['Rule', 'Area', 'What the app must do', 'How we check it', 'Wave', 'Status', 'Test that proves it'], [10, 22, 78, 56, 8, 13, 48], R, 'F')
sheet('V6.6 new', 'New with V6.6: recording, class review and what the app remembers', 'The new rules, the one that changed, and where the app must differ from the prototype. Status and test come from the build register, not from this file.', ['Id', 'Kind', 'What the app must do', 'Where in the app', 'How we check it', 'Test that proves it', 'Status', 'Only a person can check'], [12, 16, 56, 38, 50, 44, 13, 50], N, 'G')
sheet('Class actions', 'What a coach can do on a day', 'Decided by the schedule, never by a setting. One function in the code decides this for every screen.', ['When', 'The coach sees', 'Never shown', 'Rules'], [46, 60, 50, 26], [
  ('The day has no class', '"No class on Tue" and one action: Add a class', 'Cancel, Reschedule, Provide feedback, Broadcast, Arrange a make-up', 'V6-R-20'),
  ('The day has classes, none tapped', 'The list of classes for that day', 'Any class action', 'V6-R-21'),
  ('The coach taps one class', 'It is outlined, with four actions: Provide feedback, Send broadcast message, Cancel the class, Reschedule to another day or time', 'Arrange a make-up', 'V6-R-21, V6-R-22, V6-R-47'),
  ('The coach taps the same class again', 'The actions close', 'Any class action', 'V6-R-21'), ('The coach changes the day', 'The new day; the earlier choice is cleared', 'Actions for the earlier class', 'V6-R-21'),
  ('The coach adds a class on an empty day', 'The same day again, with the new class listed and its actions available', 'An empty day', 'V6-R-23'),
  ('The coach cancels or reschedules', 'The message to families, to approve first', 'Any message sent without approval', 'V6-R-24, V6-FIX-12')])
sheet('Today by stage', 'What Today shows, decided from facts', 'Checked in this order. The first true line wins. The order of checks 3 to 7 is a product ruling, not shown in the prototype.', ['Check', 'Fact', 'Stage', 'What the coach sees'], [8, 42, 34, 90], stages)
sheet('Screens', f'All {len(screens)} screens', 'Wording is the drawing example with fictional names. Exact positions, sizes and colours are measured from the prototype and checked by the computer.', ['Screen', 'Name', 'What it does', 'How the coach gets there', 'On screen, top to bottom', 'Controls', 'Wave', 'Status'], [12, 26, 46, 32, 52, 46, 8, 13], screens, 'H')
sheet('Actions', 'What every tap does', 'Review-tool buttons that exist only in the prototype are left out.', ['Action', 'What happens', 'Name in the code', 'Wave', 'Status'], [12, 72, 20, 8, 13], acts, 'E')
sheet('Setup paths', 'The two ways in', 'Every step can be left and resumed.', ['Step', 'Coach who finds the app', 'Coach invited by an academy'], [8, 46, 46], [(n + 1, a, b) for n, (a, b) in enumerate(zip(['Welcome', 'Create account', 'Your profile', 'Name your academy', 'Tell us when you teach', 'Your week', 'Building your space', 'Your page is ready', 'Make it yours', 'Today'], ['Welcome', 'Your invitation', 'Verify your number (see OD-5)', 'Your role', 'Your profile', 'Your classes', 'Building your space', 'Your page is ready', 'Make it yours; then Today', '']))])
sheet('Personas', 'Who uses it', 'One app for all. No coach is ever asked to pick a persona.', ['Persona', 'Wants to', 'First value', 'Starts at stage'], [28, 46, 50, 30], table(spec, '## 2. Who it is for'))
look = json.loads((D.parents[2] / 'src/library/data/look.json').read_text()); subj = lambda s: s.title()
TS = [(subj(t['subject']), 'Theme', t.get('name', t['id']), t['id'], 'Default' if t['default'] else '') for t in look['themes']] + [(subj(p['subject']), 'Colours', p.get('name', p['id']), p['id'], 'Default' if p['default'] else '') for p in look['palettes']]
sheet('Themes and colours', 'Fixed choices, offered by subject taught', 'A coach picks from these and can never type a colour or tone.', ['Subject', 'Kind', 'Name', 'Library id', 'Default'], [18, 14, 28, 34, 12], sorted(TS, key=lambda r: (r[0], r[1] != 'Theme')))
fixes = [(a, w, t) for a, w, t in table(dec, '## 5. Fix while building')]
sheet('Prototype faults', 'Do not copy these from the prototype', 'Everything else is copied exactly.', ['Id', 'Wave', 'What is wrong and must be right in the app'], [14, 8, 110], fixes)
opens = table(dec, '## 4. Open: the founder decides')
sheet('Your decisions', 'Open decisions', 'Work does not wait. The recommendation is used until you answer. Write your answer in the yellow cells.', ['Id', 'Question', 'Used until you answer', 'Needed by', 'Your answer'], [9, 70, 60, 16, 40], [tuple(o) + ('',) for o in opens])
for r in range(5, 5 + len(opens)): wb['Your decisions'].cell(r, 5).fill = PatternFill('solid', fgColor='FFF6C8')
S.sheet_view.showGridLines = False; S.column_dimensions['A'].width = 30
for c in 'BCDEF': S.column_dimensions[c].width = 14
def put(a, v, **k): S[a] = v; S[a].font = Font(name=F, size=k.pop('size', 10), **k); S[a].alignment = Alignment(vertical='top', wrap_text=False)
put('A1', 'Coach Plus V6: every rule for the build', size=16, bold=True); put('A2', 'Source: the approved V6 prototype and docs/product/coach-v6 in the Parent Plus repository. If this file and the prototype differ, the prototype wins.', color='5A6B7A')
for i, h in enumerate(['Progress', 'Total', 'Done', 'In progress', 'Blocked', 'To do'], 1): c = S.cell(4, i, h); c.font = Font(name=F, size=10, bold=True, color='FFFFFF'); c.fill = HF
for r, (n, col, cnt) in enumerate((('Rules', 'F', len(R)), ('Screens', 'H', len(screens)), ('Actions', 'E', len(acts))), 5):
    put(f'A{r}', n); rng = f"{n}!${col}$5:${col}${4 + cnt}"; S[f'B{r}'] = f'=COUNTA({rng})'
    for c, h in zip('CDEF', 'CDEF'): S[f'{c}{r}'] = f'=COUNTIF({rng},{h}$4)'
    for c in 'BCDEF': S[f'{c}{r}'].font = Font(name=F, size=10)
put('A9', '"Done" is allowed only with finished code, a passing test and saved evidence. The computer refuses it otherwise.', color='5A6B7A')
put('A11', 'Sheets', bold=True, size=11)
for r, (n, t) in enumerate((('Rules', f'{len(R)} rules, with the test for each'), ('V6.6 new', f"{len(N)} lines: where in the app, which test, and what only a person can check"), ('Class actions', 'What a coach can do on a day, with and without a class'), ('Today by stage', 'How Today decides what to show'), ('Screens', f"{sum(r['kind'] == 'screen' for r in trace.values())} screens: purpose, wording and controls"), ('Actions', f'What each of the {len(acts)} taps does'), ('Setup paths', 'Steps for a new coach and an invited coach'), ('Personas', '13 kinds of coach'), ('Themes and colours', '12 themes and 20 colour sets'), ('Prototype faults', 'What the build must correct'), ('Your decisions', 'Open questions, with space for your answers')), 12):
    put(f'A{r}', n, color='1D6FD6', underline='single'); S[f'A{r}'].hyperlink = f"#'{n}'!A1"; put(f'B{r}', t)
wb.save(sys.argv[1]); print({ws.title: ws.max_row - 4 for ws in wb})
