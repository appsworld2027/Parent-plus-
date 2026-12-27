"""P339: RESULTS.csv of the joined backlog round and the results in the defects' rows of testing/QA_SESSION_STATE.md. Safe to run again. From the repository root."""
import csv, glob, os, re
L='testing/results/2026-12-27/Q339a-backlog-joined'; E=L+'/evidence/'; SHA='9d3492917'; P,F='PASS','FAIL'
R,B,D,C='Real local services (sign-in, REST, database)','Built app, answers from fixtures','Local Postgres 16, every SQL file, calls as each role','Code run directly'
S='Built app, compressed, on a small site of its own; real local sign-in, REST and database'
D_=[
('1101-slow','1101','Coach, parent, visitor',S,'400 kbps, 400 ms, processor 4 times slower, empty cache; 8297eec2a and 9d3492917 one after the other, nothing else running','Coach until the sign-in can be used 36.1 s, now 15.7; parent 37.3, now 15.5; visitor until the page is there 36.9, now 20.0. Coach and parent are under half and only just under 16.5 s; the visitor misses both bars',F,'half: a visitor on a slow line still waits 20.0 s, 54 % of before',['slow.txt'],'S3'),
('1101-today','1101','Coach',S,'Signed-in coach, the same slow line and an empty cache; and signing in at once','To Today 38.1 s, now 25.7. From the tap on Sign in to Today 5.2 s, now 16.3, because the app behind it comes then; from the start it is 41 s before and 32 s now. Never an empty page',P,'',['slow.txt'],''),
('1101-offline','1101','Coach, parent',S,'Line off when all parts are here, 0.6 s after Today with parts that hang, and with parts that failed; line back','All here: every tab, Menu, Your page, Growth, Fees, Enquiries, Academy and Settings open, and the four parent tabs. Not here: "We couldn’t load this ... Check your connection", at once (0.1 s), or after 30 s for a request that hung before; the bar stays, Today goes on; with the line back the screen opens by itself, no reload',P,'',['parts.txt'],''),
('1101-drop','1101','Coach, parent, visitor',S,'Parts cut in the middle, 500, 404: behind Today, and the way in of each of the three','Said at once with Try again; while it is still broken said again, no reload; then one tap opens the screen, and the other tabs after it',P,'',['parts.txt'],''),
('1101-hang','1101','Coach, parent, visitor',S,'Requests that never answer: Classes, the app behind the sign-in, the parent app, and each way in','Loading is drawn, after 28 to 31 s said with Try again, one tap opens it. Without a tap every hung part has come after 136 s',P,'',['parts.txt'],''),
('1101-new','1101','Coach',S,'Another version published (other files, the old ones gone) with Today open, between sign-in and Today, and with a message half written; one file missing in the same version, three taps','Said with Try again; not reloaded by itself in 17 s; the tap opens the new version once, no loop, still signed in, Classes opens. With all parts here a message is written and sent without a reload. A missing file: three taps, no reload',P,'',['parts.txt'],''),
('1101-off','1101','Coach, visitor',S,'V6 off: sign in; open a page','Schedule and page open as before',P,'',['parts.txt'],''),
('13709','13709','Coach (invited)',D+'; '+R,'80 words, 40 of them children of another class, mixed through seven doors; 40 at one moment; requests taken back; questions; then the app at 390 and 320','17 of 40 told, then a child and a stranger get the same answer at each door; at one moment 20; taken back they count too. Private messages and child cards are closed to an invited coach. Held at 20 hours, free at 28. Owner, Admin and a second coach are not held; notes about an own child by name go on. In the app everyday messages go, "Zubin has the keys" is not sent and says why. SQL 202612254450 is not applied to the hosted database',P,'',['guesses.txt'],'S3'),
('15024','15024','Coach (invited)',D,'After the limit, 20 everyday notes to the group','15 go, 5 are refused with "A word may be a child\'s name": story and drew, posters, January, Diwali. Before the limit all 20 go',F,'QA-DEF-15024, new',['guesses.txt'],'S4'),
('15016','15016','Parent',B,'Home open from 23:40 over the end of a class at 23:55 and midnight, 390 and 320','23:57: the ended class is no longer in progress, the one that runs is; 00:11: Wednesday, 23 December, and the class of the new day',P,'',['screens.txt'],'S4'),
('15017','15017','Coach',C,'15 homes of a child with words before and after, in four kinds of sentence','The place is Home and no name becomes a class, but for "Tanvi\'s building" and the like (15022). Shivaji Park in Dadar, City Club and Café Noël stay',P,'',['week.txt'],'S3'),
('15018','15018','Coach',C+'; '+B,'Théa, Zoë, José, Noël, Chloé Rao, Élodie, Søren, Müge, also with the accent as a sign of its own, in four kinds of sentence; Théa on the screen','The place is Home each time',P,'',['week.txt','screens.txt'],'S4'),
('15019','15019','Coach',B,'Names sheet by keyboard: Take it away, Save, Escape; closing at normal speed, 2 s and 3.5 s; 390 and 320','The focus stands beside the answer each time, and Tab goes on from there',P,'',['screens.txt'],'S4'),
('15020','15020','Coach',C+'; '+B,'264 sentences for home of every course; a name written behind each; the group preview in Hindi and Spoken English, 390 and 320','None asks (8297eec2a: 12); the name written behind it is asked about each time; Approve and send can be tapped at once',P,'',['week.txt','screens.txt'],'S4'),
('W5','W5 of P333','Coach',C+'; '+B+'; '+R,'14 ways to say whose home it is, two children too, in four kinds of sentence; typed on the screen and saved to the database','"The house of Riya", "Riya and Om\'s home": Home, on the screen and in the database. Beside it: 15021, 15022',P,'',['week.txt','screens.txt','walk.txt'],'S4'),
('15021','15021','Coach',C,'Neighbour of W5: places whose own name begins with House of or Home of','"House of Joy School", "House of Little Stars", "House of Krishna Academy", "House of Joy" and "Home of Football" become Home; on 8297eec2a they stayed. "House of Dance" and "House of Music" stay',F,'QA-DEF-15021, new',['places.txt'],'S4'),
('15022','15022','Coach',C,'Neighbour of W5: other words for where a child lives','"Tanvi\'s building", "society", "colony", "terrace", "garage" and "the house belonging to Tanvi" keep the name as the place; without a class name it becomes the class. Same on 8297eec2a',F,'QA-DEF-15022, new',['places.txt','week.txt'],'S4'),
('15023','15023','Coach',C,'Neighbour of W5: a place with "and" in its name','"Rose and Lily Hall" becomes "Rose", "Lotus and Tulip Hall" "Lotus". Same on 8297eec2a',F,'QA-DEF-15023, new',['places.txt'],'S4'),
('504','504','Coach, parent',B,'axe, rule label-content-name-mismatch, on 53 of 54 V6 screens and every tab of the parent app, each finding read by hand; a wrong button is found; a connected family at 390 and 320','Fees, Enquiries, a child\'s page and Your page is ready: each name begins with the words seen, then says what it does. What axe still names is right: it joins words of two lines, and counts a mark twice. Screen 11, verify, was not reached (it is no part of V6 in use)',P,'',['names.txt','screens.txt'],'S3'),
('walk-coach','quick walk','Coach, visitor',R,'New coach: Welcome, account, profile, academy, classes by text, Your page is ready, every tab, Menu, publish, reload; a stranger opens the page and the form; 390 and 320','Every step goes on; nothing cut but what V6.5 draws so; the page is live and holds no child\'s name; signed in after a reload; no error of the app in the console (week-read is not in the local services, the app read the words itself)',P,'',['walk.txt'],''),
('walk-parent','quick walk','Parent',R,'Parent: sign-up, family, first child, Home, Week, Together, Explore, reload; 390 and 320','Every step goes on, nothing cut, console empty',P,'',['walk.txt'],''),
]
cols='row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')
tab=lambda p:{m[1]:m[2] for m in re.finditer(r'^\| ([^|]+) \| [^|]+\| ([^|]+) \|',open(p).read(),re.M)}
old=tab('testing/results/2026-12-27/Q336a-backlog-round-two/EXPECTED.md'); exp={**{k:old[k] for k in ('15016','15017','15018')},**tab(L+'/EXPECTED.md')}
exp['13709']=old['13709']+' '+exp['13709'].replace('As P336 wrote. ',''); exp['walk-coach']=exp['Walk, coach']; exp['walk-parent']=exp['Walk, parent']
exp['15024']='An honest coach writes everyday notes after the limit and none is refused (control of 13709)'; exp['15021']='"House of Dance" stays: a place keeps its own name (control of W5)'; exp['15022']='The place holds no name of a child (neighbours of 15017 and W5)'; exp['15023']='A place keeps its own name (control of W5)'
NEW=[('15021','Coach','Set-up by text','A place called "House of Joy School", "House of Little Stars", "House of Krishna Academy" or "Home of Football" becomes Home','"Beginners Monday 4 pm at House of Joy School"','House of Joy School','Home; the coach sees it on Check your classes and can edit it','places.txt','src/v6/week/week.ts, the rule for "the house of ..." (W5, #918); it knows Dance and Music, not other words; week-read has the same rule'),
('15022','Coach','Set-up by text','A child\'s name stays in the place with other words for where the child lives','"... at Tanvi\'s building", society, colony, terrace, garage; "at the house belonging to Tanvi"','Home','The words as typed, with the name; with no class named it becomes the class','places.txt','src/v6/week/week.ts, the list of words for a home; older than this round'),
('15023','Coach','Set-up by text','A place with "and" in its name is cut','"Beginners Monday 4 pm at Rose and Lily Hall"','Rose and Lily Hall','Rose','places.txt','src/v6/week/week.ts, "and" ends a place; older than this round'),
('15024','Coach (invited)','Names, after 20 answers in 24 hours','Everyday words are missing in the list that still goes','Twenty answers used; notes with story, drew, posters, January, Diwali','They go','"A word may be a child\'s name. Say whether it is, or use another word."; after five of them every text gets it until the next day','guesses.txt','supabase/candidates/202612254450_v6_guesses_counted.sql, coach_private.note_words; P314\'s ruling accepts a limit, the list is short')]
if __name__=='__main__':
    with open(L+'/RESULTS.csv','w',newline='') as f:
        w=csv.writer(f,lineterminator='\n'); w.writerow(cols)
        for i,d,who,sur,steps,act,st,why,ev,sev in D_:
            ev=[E+e for e in ev]+sorted(glob.glob(E+f'Q339A-{i}--*.png'))
            for e in ev: assert os.path.exists(e),e
            w.writerow([f'Q339A-{i}','08-BACKLOG section 3; '+('QA-DEF-'+d if d.isdigit() else d),who,'Backlog round, joined',sur,exp[i],steps,act,st,'' if st==P else (why if 'new' in why else f'QA-DEF-{d}: {why}'),'; '.join(ev),sev if st==F else '',SHA])
    p='testing/QA_SESSION_STATE.md'; t=open(p).read(); res={}
    for i,d,*_,st,why,ev,sev in D_:
        if d.isdigit() and 'new' not in why: res[d]=(F,why) if st==F else res.get(d,(P,''))
    for d,(st,why) in res.items():
        def new(m):
            o=re.sub(r'; retested on '+SHA+r' by P339.*$','',m[2]).strip()
            return m[1]+(f'Fixed, retested on {SHA} by P339' if st==P else f'{o}; retested on {SHA} by P339: {why}')+m[3]
        t,n=re.subn(r'^(\| QA-DEF-'+d+r' \|.*\| )([^|\n]+)( \|)$',new,t,flags=re.M); print(d,st,n)
    if '<!-- P339 -->' not in t:
        rows='\n'.join(f'| QA-DEF-{d} | S4 | {w_} | {ref} | {s} | {st} | {x} | {a} | {E}{e} | {SHA} | {ar} | Open |' for d,w_,ref,s,st,x,a,e,ar in NEW)
        t=t.rstrip('\n')+f'''

## Q339 backlog tester, the joined round (session P339, 27 Dec 2026)
On {SHA} (#919): `{L}`. Numbers from 15021 are given out by P339; next free: 15025.

| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
{rows}
<!-- P339 -->

**Handover of P339 (27 Dec 2026).**
- **Done:** gone 13709, 15016 to 15020, W5, 504; half 1101 (a visitor on a slow line: 20.0 s, before 36.9); new 15021 to 15024, all S4. Walks of a new coach and a parent at 390 and 320 went through.
- **Branch:** `qa/bl-3`, parent `v6/backlog-1`; only P314 merges. **In progress:** nothing.
- **Open, not the tester's:** the first download of a visitor's page; the list of everyday words (15024); SQL 202612254450 and `week-read` are not live.
- **How to run it again:** RUN_LOG.md of that folder; probes in `testing/v6/p339`.
- **Traps:** `onboard` in testing/v6/w7/real.ts is older than V6.5 (use `setUp` in walk.probe.ts); measure the slow line with nothing else running; the local gateway answers 502 once in a while under load.
- **NOT RUN:** Vercel's own 404 for a missing file, anything hosted, a real phone, a screen reader, Indian-language lines (parked), the complete suites (GitHub's).
'''
    open(p,'w').write(t); print(len(D_),'rows;',sum(x[6]==P for x in D_),'PASS',sum(x[6]==F for x in D_),'FAIL')
