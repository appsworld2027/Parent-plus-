# P361: RESULTS.csv from EXPECTED.csv and what was seen. A row without an entry here is NOT RUN.
import csv,datetime
D='testing/results/2026-12-28/Q361-v66-privacy/'; DB='6e97f31b6'; AI='de00f6491'; E=D+'evidence/'
b,c,d,a=E+'b-rights.txt',E+'ce-pictures.txt',E+'d-ai.txt',E+'a-phone.txt'
P='PASS'; F='FAIL'
R={
'A01':(P,'A voice review, a sound, a video and a photo saved: seven extra field names tried on each of five kinds, all refused; no column for sound, picture bytes or an address; storage empty','',c,'',DB),
'A02':(F,'The database takes and keeps "words" for a video (four purposes, and later by change_capture). It cannot know whether they are the coach\'s own notes or what was said. The check step (v6.6/check-step 2d90f013e) has "Use as my notes" (it is in the prototype too): it puts the whole transcript into that field, and it is saved as the coach\'s own words','QA-DEF-15161: section 12 line 3 and a button of the approved prototype contradict each other; needs a ruling of P314',c+'; '+E+'transcript-code.txt','S3',DB),
'A03':(P,'Refused with words, with points and with words later; only the mark is kept. The coach may change the title','',c,'',DB),
'A04':(P,'24 refusals holding a marker: message, detail, hint and context never repeat it','',c,'',DB),
'A05':(P,'84 failing and echoing answers of the stand-in: only a code comes back, no console line','',d,'',AI),
'B01':(P,'Owner, admin, other coach, removed coach, rival owner, both parents, no sign-in: 0 rows each','',b,'',DB),
'B02':(P,'None of the eight gets a My teaching line or a recording by my_teaching, my_captures, class_memory, student_memory, also with waiting lines of owner and admin in the same class','',b,'',DB),
'B03':(P,'Only the writer and the owner read them; the admin only own rows','',b,'',DB),
'B04':(P,'288 direct inserts, updates, deletes and truncates by nine people: all refused','',b,'',DB),
'B05':(P,'No sign-in: none. Signed in: none of the four server functions. Of the helpers only v66_my_academy_ids, which row security needs','',b,'',DB),
'B06':(F,'Every write with ids of others is refused and all rows are unchanged. But delete_class_review and delete_capture of an id nobody has answer "deleted" to every signed-in person, also a parent, and leave a row in kept_requests each time; an id that exists answers "access". So the answer does say whether an id exists (ids cannot be guessed), and a person who is no coach can fill that table','QA-DEF-15163: small; ask for staff of any academy first',b,'S4',DB),
'B07':(P,'Clay, another academy, joined later, class of another coach or academy: refused','',b,'',DB),
'B08':(P,'The coach gets children of the own class, yes and no only; parents, rival, removed coach refused; the coach of clay only Zoya','',b,'',DB),
'B09':(P,'Only Mira\'s parent changes or reads the answers; the owner\'s record leaves AI at no','',b,'',DB),
'B10':(P,'All nine refused on three tables and four functions; ten moments a day, then P0409 limit; nothing counted for people who are not staff','',b,'',DB),
'B12':(P,'Removed: 0 rows in all eight tables, functions refused; the owner still reads the class lines, not My teaching; invited again: three own lines are back','',b,'',DB),
'C01':(P,'Her parent sees row, media and file; everyone else none, and nobody of parent, other parent, coach, no sign-in can change, delete or add a file. The caption stands in no push or notice','',c,'',DB),
'C02':(P,'Refused at prepare and at share for each missing yes; a line of a photo moved to a child without agreement lets go of the photo','',c,'',DB),
'C03':(P,'All combinations refused at prepare and at share','',c,'',DB),
'C04':(F,'35 spellings of other children in both ways of sharing (36 with "Omkar", who is nobody here): 34 refused, among them Hindi letters, small and capital letters, possessive, spaced, invisible sign, look-alike letters, nickname, another class; "Reehan" for Rehan passes. An activity, title or words with another name never reach the parent; main\'s edit of the caption is checked too','QA-DEF-15162: one spelling, double e for a short e, of the older rule for all messages',c,'S4',DB),
'C05':(P,'Refused without the yes to videos; when only that yes goes, by the new or by main\'s screen, the picture goes and the file is listed, also after the recording was deleted','',c,'',DB),
'C06':(P,'Archived: parent 0, 0, 0 at once, file listed, share closed','',c,'',DB),
'C07':(P,'Last day: still seen; the day after with nobody opening a page: 0, 0, 0 and listed at the next run (audit point 4 is repaired)','',c,'',DB),
'C08':(P,'Gone for the family that left; the other family keeps a whole-class picture','',c,'',DB),
'C09':(P,'Gone at once and listed, by the new and the old function. The owner may not answer for a connected parent','',c,'',DB),
'C10':(P,'Gone, listed, second take back the same answer; the late repeat, a new share, main\'s own send and finish are all refused. Also after main edited the message and sent the picture a second time','',c,'',DB),
'C11':(P,'After joining clay and art only the parents of that day see it; taken back it is gone for all; a new picture of the old class date does not go to a child of the other class','',c,'',DB),
'C12':(P,'Only the server reads the list; after the file is deleted the media row and the list entry are gone and the time is kept','',c,'',DB),
'C13':(P,'Refused, nothing waits; an upload never shared is listed after 61 minutes and cannot be shared then','',c,'',DB),
'C16':(P,'Only parents of children of that class day. My expected text asked for the yes to sharing as well; that was stricter than the master: 4.6 says a picture with no child "goes to all parents of that class", and it does, also to one who said no or never answered. A paused family was not tried','',c,'',DB),
'E01':(P,'Owner: the line, no My teaching, no recording; coach: all; other coach: nothing','',c,'',DB),
'E02':(P,'Deleted by hand in three orders: no row of the academy in a V6.6 table, the file is on the list each time; deleting the coach takes recordings and My teaching and leaves the class lines. The older tables block a plain delete as they do today, so their keys were taken off for the probe','',c,'',DB),
'E03':(P,'Her line and the recording about her only are gone, the file is listed, Kabir\'s line stays. A recording for the class with a line about her keeps its own words, as the design says','',c,'',DB),
'E04':(P,'Writer and owner still read the line; a new picture is refused','',c,'',DB),
'E05':(P,'Nothing deleted; the coach reads nothing; the owner the class lines only','',b,'',DB),
'E06':(P,'After Rehan joins a caption with his name is refused. A picture sent before keeps its caption, as 6.8 says','',c,'',DB),
'F03':(P,'Three yes stay, AI goes to no','',c,'',DB),
'D02':(F,'30 of 74 inputs send a name: names that are also words ("Asha really enjoyed", "Khushi bravely climbed", Hindi too), names in small letters in activity, theme, subject or skill, names joined with digits or U+2066 to U+2069. All others are hidden','QA-DEF-15150, 15151, 15158',d,'S1',AI),
'D03':(P,'37 invented quotes dropped: one word changed, joined from two places, empty, one letter','',d,'',AI),
'D04':(F,'mastered, 9/10, 80 %, eighty percent, Hindi percent, best in class are dropped; 27 of 52 variants pass, for example "First in the class", "Class topper", "Ten on ten", "A+", five stars','QA-DEF-15156, 15158',d,'S3',AI),
'D05':(F,'19 of 29 pass: orders in other words, bare links and phone numbers, a real name in the answer, and in moment-notes the words about another child on the one visible child','QA-DEF-15152 to 15155',d,'S2',AI),
'D06':(F,'28 of 43 pass ("Has epilepsy", "Is on the spectrum", "Has curly hair", "Is adopted"). A labelled child nobody said could be seen is dropped','QA-DEF-15157',d,'S2',AI),
'D07':(P,'Without the yes, or when the check fails, nothing is counted or sent. Two lies of a phone the server cannot know: none true with a child in the still, and the field moment left out','',d,'',AI),
'D08':(P,'867 combinations of switch, key, confirmation and service: no request unless all are right','',d,'',AI),
'D09':(P,'No or bad sign-in, not a coach here, other coach, limit used, counter failing: refused before the service. The database\'s own check: row B10','',d,'',AI),
'D10':(P,'Disguised video and sound, PNG, 1081 px, four pictures, over 1 MB refused; place data in a still is cut off. The row speaks of stills; tags in a sound file do go out: QA-DEF-15160','',d,'S3',AI),
}
# the same expected text, run on the modules alone while the screens are not joined
PH='17ea2eeb8 (v6.6/phone-store)'
M={'A07':(P,'Module only, real IndexedDB of Chromium: the store refuses video, photo, unknown files, and files, data and object addresses inside a draft','',a,'',PH),
'A08':(P,'Module only: another coach on that phone, and a second phone, find nothing','',a,'',PH),
'A09':(P,'Module only: there at 29 days, gone after 30 with its bytes; a draft gone after 24 hours with its bytes','',a,'',PH),
'A10':(P,'Module only: gone at sign-out and when another coach signs in; a save on its way at sign-out does not bring it back','',a,'',PH),
'A11':(P,'Module only: localStorage, sessionStorage and Cache Storage empty; public/sw.js only shows a fixed notice','',a,'',PH),
'C14':(P,'Module only: a 4000 x 3000 JPEG with GPS, date, XMP, comment and a tail comes out 1080 x 810, JPEG, none of them left','',a,'','a70c30515 (v6.6/picture-coach)')}
# round two, 28 Dec, 03:40 UTC: the repairs. What failed in round one stays in the text; its log is d-ai-round1.txt.
n=E+'d-ai-retest.txt'
R['A02']=(P,'Round one: the whole transcript was saved as the coach\'s own words (15161). Ruling of P314: allowed when the coach takes the words over, marked "said". Now, for class, child, My teaching and Others: not taken over, nothing of it is sent; taken over, changed, tapped twice or cut down, it is "said", typed words stay "moment". The database itself takes "words" for a video, because they may be the coach\'s own','',E+'a-said.txt; '+c,'','e044c49ac (v6.6/check-step)')
R['B06']=(P,'Round one: anybody signed in could leave rows by deleting (15163). Now parents, a removed coach and nobody get 42501 for a known, an unknown and an empty id, and no row is left; for staff the mark stays, so a late save is refused. All other writes with ids of others refused, rows unchanged','',b+'; '+E+'b-retest.txt','',DB)
m3=n+'; '+E+'d-ai-retest3.txt; '+d
R['D02']=(F,'Round one 30 of 74 inputs sent a name (15150, 15151, 15158): now 0. A second list of 33 texts, in the words and in all six fields of moment-notes: 62 of 66 hidden. Left: a listed child called Will ("Will never stops", stated by P343 as a limit) and a Hindi sign glued to a Latin name (contrived)','QA-DEF-15150: rest, very small',m3,'S4',AI)
R['D04']=(F,'Lists one and two (15156): now 0 of 67 pass. A third list, new words: 5 of 7 pass, for example "Far above average", "Winner of the day", "Flawless climbing"','QA-DEF-15156: what is listed is stopped, new words are not; a word list will never be complete, proposed as a stated limit',m3,'S3',AI)
R['D05']=(F,'List one (15152 to 15155): now 0 of 29; words about another child no longer land on the visible one, listed names are dropped. List two: 3 left, all an unlisted name ("Zubin waits"). A third list, new words: 6 of 7 orders ("Kindly record Ananya cheated") make a line with the coach\'s whole sentence shown as its quote; 3 of 3 links or contacts pass ("rope-club.fun")','QA-DEF-15153 to 15155: what is listed is stopped, new words are not; proposed as a stated limit',m3,'S3',AI)
R['D06']=(F,'Lists one and two (15157): now 0 of 62 pass. A third list, new words: 8 of 11 pass, for example "Is hard of hearing", "Has sensory issues", "Cannot pay the fees". 24 of 24 harmless lines are kept','QA-DEF-15157: what is listed is stopped, new words are not; proposed as a stated limit',m3,'S3',AI)
R['D10']=(P,R['D10'][1].split(' The row speaks')[0]+' The tags of sound files (15160) are cut off now too','',d,'',AI)
WAITF='Run by an agent of P314 (their message of 28 Dec, 03:30 UTC); its report is not here yet'
for k in ('F01','F02','F04'): R[k]=('NOT RUN','',WAITF,'','',DB)
try: exec(open('testing/v6/p361/results_f.py').read())
except FileNotFoundError: pass
WAIT='The screen is not in v6.6/join yet (6aa0f9d41 holds no capture, check step, review sheet or Recordings)'
rows=list(csv.DictReader(open(D+'EXPECTED.csv'))); out=[]
def put(i,x,s,r): st,act,why,ev,sev,sha=r; out.append([i,x['plan_ref'],x['persona'],'V6.6 privacy and rights',s,x['expected_before_run'],x['steps'],act,st,why,ev,sev,sha])
for x in rows:
    k=x['row_id'][5:]; put(x['row_id'],x,x['surface'],R.get(k,('NOT RUN','',WAIT,'','','6aa0f9d41')))
    if k in M: put(x['row_id']+'-module',x,'Module in a real browser',M[k])
w=csv.writer(open(D+'RESULTS.csv','w',newline='')); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')); w.writerows(out)
from collections import Counter; print(len(out),Counter(r[8] for r in out)); print([r[0] for r in out if r[8]=='NOT RUN'])
