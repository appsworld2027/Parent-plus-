# Round three, 28 Dec 2026, 08:00 UTC: the joined screens (v6.6/join-next 6fac2f9f4), Chromium with its pretend camera, a stand-in server; and P314's report for (f). Read by results.py.
J='ccd90c83b (v6.6/join-next)'; J1='6fac2f9f4 (v6.6/join-next); sign-in and the phone store are the same in ccd90c83b'; q=E+'app-record.txt'; v=E+'app-review.txt'; tb=E+'app-tabs.txt'
LIM=' Chromium only, pretend camera, stand-in server; NOT RUN on Safari or a real phone.'
R['A06']=(P,'Every fetch, XHR, beacon and socket message was read with its bytes. Video: before the tap nothing, after it one sound (audio) to review-words and three JPEG stills to moment-notes; Save sends no file. Voice review: the sound only to review-words, Save sends lines only. Shared photo: one JPEG to storage. A kept sound is in no request.'+LIM,'',q+'; '+v,'',J)
R['A07']=(P,'After Save, Discard, sharing and closing in the middle: no object address answers, no video element is left, and IndexedDB, both storages and caches hold no video, photo, still or word of the video. While it is checked the phone store holds words and sound only.'+LIM,'',q+'; '+v,'',J)
R['A08']=(P,'The kept sound lies in IndexedDB of that browser and is in no request; a second phone was tried on the store alone (row -module).'+LIM,'',q,'',J)
R['A09']=(P,'Opened after 29 days: there. Opened after 30 days: gone. The 24 hours of an unfinished recording were tried on the store alone (row -module).'+LIM,'',q,'',J)
R['A10']=(P,'The coach is asked first; after sign-out neither sound nor address is left. In a second tab it is different: row A12.'+LIM,'',q,'',J)
R['A11']=(P,'No cache, no service worker entry with a recording, no picture in the storages while a photo is in front of the coach.'+LIM,'',q,'',J)
R['A12']=(F,'On a build whose sign-in is shared over tabs (test, preview): the other tab does not learn that the coach signed out, also not when they come back to it. It still shows Home and the sheet, the video stays in its memory, and a running recording goes on with camera and microphone (up to its own limit of three minutes). What holds: the phone store is empty, Save there is refused, no sound comes back, nothing is sent, and it is gone when the tab is opened again. In production sign-in is for each tab, so the case is smaller there; not run','QA-DEF-15164',tb,'S3',J1)
R['A13']=(P,'Video and photo, while checked and on the card before sharing: no controls, nodownload, nofullscreen, no picture in picture, no cast, a real right click opens no menu, no such button. The parent\'s card has no link or button on the picture.'+LIM,'',q+'; '+E+'app-pages.txt','',J)
R['C14']=(P,'A chosen photo of 3000 x 2000 with place, date and comment, called IMG_Kabir_home.jpg: what goes to storage is 1080 x 720 without any of them, and the file name is sent nowhere.'+LIM,'',q,'',J)
R['C15']=('NOT RUN','The app asks for an address that lives 10 seconds. The database gives the file to nobody after take back (rows C01, C10)','Needs a real Storage service; the local services have none, and hosted steps are P314\'s',E+'app-pages.txt; '+c,'',J)
R['C17']=(P,'The card shows coach, class, activity and caption. Taken back while the parent looks: picture and caption go after 30 seconds without a reload. No link, button or menu on the picture.'+LIM,'',E+'app-pages.txt','',J1)
R['D01']=(F,'Behaviour is right for all four buttons: from opening to the tap no request carries words, sound or pictures. The texts: Fill in the notes and Save and share say it. "Prepare my review" in the review sheet says "Our speech service turns this recording into words": not that the sound leaves the phone, and it is an outside service. The same button in the check step says "The recording is sent once"','QA-DEF-15165: V6-R-79 asks for a text that says so',q+'; '+v,'S3',J)
R['E07']=(P,'Eight lines with classmates in the words, the exact words and activities, among them children who joined after the note, one of another class, Hindi letters, other spellings and a name that is a word: all shown as "a classmate", also in labels for a screen reader; "Jumped for joy" stays. Only "Z.oya", broken by a point on purpose, is not found.'+LIM,'',E+'app-child.txt','',J)
R['B11']=('NOT RUN','The database gives no other person a row (B01, B02), so no screen can show one','Not opened in the app with a real sign-in as owner, admin and parent',b,'',J)
G='testing/v6/p314/v66-database-live-proof.md on v6.6/records 5a3cd6337 (run by an agent of P314, not by P361)'; D6='6e97f31b6'
R['F01']=(P,'Report of P314: 81 REST answers and the browser journeys of main are the same before and after the six files. Limit: photo upload in the browser, voice, AI and push were NOT RUN there; three older probes fail before and after alike','',G,'',D6)
R['F02']=(P,'Report of P314: 253 files, 3,262 tests the same with and without; one ran out of time without the files and passes alone. Limit: these tests build a part of the schema','',G,'',D6)
R['F04']=(P,'Report of P314: 1,096 existing objects compared, no right, policy or row security changed','',G,'',D6)
# Round four, 28 Dec 2026, 09:10 UTC: P356's repair of 15165, and the sound that is written while the coach still speaks (15100).
UI='7c6518263 (v6.6/review-ui)'; un=E+'app-unfinished.txt'
R['D01']=(P,'For all four buttons: from opening to the tap no request carries words, sound or pictures, and the text says what is sent. Round one: "Prepare my review" did not say that the sound leaves the phone (15165); now: "The recording is sent once to be turned into words, and is not kept there."'+LIM,'',q+'; '+v,'',UI+'; other buttons '+J)
R['A09']=(P,'Kept sound: there after 29 days, gone when the app opens after 30. An unfinished class review, written to the phone every five seconds: found again after the page died, gone when the app opens after 24 hours.'+LIM,'',q+'; '+un,'',UI+'; kept sound '+J)
R['A10']=(P,'The coach is asked first; after sign-out neither a kept sound nor an unfinished recording nor an address is left. In a second tab it is different: row A12.'+LIM,'',q+'; '+un,'',UI+'; kept sound '+J)
R['A07']=(P,R['A07'][1]+' The pieces of a class review that is still being recorded are gone after Discard and after Save too.','',R['A07'][4]+'; '+un if False else q+'; '+v+'; '+un,'',J+'; pieces '+UI)
# One small picture for each browser row, taken on v6.6/join-next 6aac27212, where the recording, child's page and parent probes ran once more with the same results.
import glob
for _p in sorted(glob.glob(E+'Q361-*--*.jpg')):
    _k=_p.split('Q361-')[-1].split('--')[0]; _r=list(R[_k]); _r[3]=_r[3]+'; '+_p; R[_k]=tuple(_r)
J2='; again on 6aac27212 (v6.6/join-next)'
for _k in ('A06','A07','A08','A09','A10','A11','A12','A13','C14','C17','D01','E07'): _r=list(R[_k]); _r[5]=_r[5]+J2; R[_k]=tuple(_r)
# Last full round, 28 Dec 2026, 09:45 UTC, on v6.6/join-3 3bb87fc7b (named by P359): browser, two tabs, parent, database with 202612281070, AI functions with my three lists.
FINAL='3bb87fc7b (v6.6/join-3)'
R['A12']=(P,'Repaired (15164): on a build whose sign-in is shared over tabs, the other tab goes to the sign-in page by itself, while it checks a video, records or holds a typed note: no video in memory, camera and microphone off, phone store empty, nothing sent, nothing to save, nothing after opening it again. Before: the tab stayed as it was and went on recording.'+LIM,'',tb+'; '+E+'Q361-A12--other-tab-signed-out-too.jpg','',FINAL)
R['B07']=(P,'Clay, another academy, joined later, class of another coach or academy: refused. New since 202612281070 (15108): words about a child who had joined and whose last day was put back are kept; a photo or video of that child is refused, and a line of a photo that goes over to them lets go of the photo','',b,'',FINAL)
R['D02']=(F,'My three lists: every listed name is hidden, also names that are words, and Will. Left: a Hindi sign glued to a Latin name ("ananya" with one Hindi vowel sign), which nobody types; no speech service was tried','QA-DEF-15150: rest, contrived',n+'; '+E+'d-ai-retest3.txt; '+d,'S4',FINAL)
R['D04']=(F,R['D04'][1].replace('5 of 7 pass','4 of 7 pass'),'QA-DEF-15156: known limit, accepted by P314 on 28 Dec',R['D04'][3],'S3',FINAL)
R['D05']=(F,R['D05'][1],'QA-DEF-15153 to 15155: known limit, accepted by P314 on 28 Dec',R['D05'][3],'S3',FINAL)
R['D06']=(F,R['D06'][1],'QA-DEF-15157: known limit, accepted by P314 on 28 Dec',R['D06'][3],'S3',FINAL)
for _k in R:
    _r=list(R[_k])
    if _r[0]!='NOT RUN' and _k[0]!='F': _r[5]=FINAL; R[_k]=tuple(_r)
R['F03']=R['F03'][:5]+(FINAL,)
# 28 Dec 2026, 10:05 UTC: the final commit of the train. The AI probes, recording, review, two tabs and "Use as my notes" ran on it again; database, parent's feed and child's page have not changed since 3bb87fc7b.
LAST='c78f575a8 (v6.6/join-3)'
for _k in ('A02','A05','A06','A07','A08','A09','A10','A12','A13','C14','D01','D02','D03','D04','D05','D06','D07','D08','D09','D10'): _r=list(R[_k]); _r[5]=LAST; R[_k]=tuple(_r)
