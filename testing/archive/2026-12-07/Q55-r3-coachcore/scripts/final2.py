import csv
D='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q55/testing/2026-12-07/Q55-r3-coachcore/'
seen='c29fc28f / dpl_9wmCyTye51F1PVqx1tZukrua6yo8'
H=['id','sev','app','area','summary','steps','expected','actual','screenshot','seen_on','suspected_file','status','retest','test_ids']
d=[
['QA-DEF-5501','S2','Coach','core-class-media','A rejected photo or video (gif, 0-byte, text renamed, avi) freezes the class media panel until reload','Open class media, select a consenting child, choose a .gif or a 0-byte photo','Plain rejection message and the panel stays usable for another file','Message shows, then Upload not confirmed. Retry the same file and students; Choose photo, Choose video and Close stay disabled; Retry repeats the error; only reload clears it','screenshots/md5--after-retry.png',seen,'src/class-media/ClassMediaPanel.tsx (pending state set before the file type check throws)','Open','Next fix retest','core-class-media-X-003;core-class-media-X-004;core-class-media-X-006;core-class-media-X-007'],
['QA-DEF-5502','S3','Coach','kind-checkins','Worth a kind check-in offers an active Send button for a child whose family is not connected','Have a child with two absences and no linked parent; open Today','No send button without an active connection (KC-04)','Active Send in Parent Plus; tapping says the family is not connected yet, nothing was sent','screenshots/kind-checkins-SC-007-V2--01-no-connected-family.png',seen,'src/checkins/CheckinsCard.tsx','Open','Next fix retest','kind-checkins-SC-007-V2'],
['QA-DEF-5503','S4','Coach','followups','Follow-up add failure on a network error says You may have 200 open already','Add a follow-up while the request fails','A message about the connection','Message blames the 200-open limit','logs/fu1.log',seen,'src/followups/rules.ts','Open','Next fix retest','followups-SC-009'],
['QA-DEF-5504','S4','Coach','core-feedback-observations','Choosing Linked class in Post silently clears the chosen child; Save then says Choose at least one student','Post > pick a student > pick a Linked class > Save','Child stays selected or the change is explained','Child cleared with no notice','logs/mp2.log',seen,'src/observations','Open','Next fix retest','core-feedback-observations-X-003'],
]
w=csv.writer(open(D+'DEFECTS.csv','w',newline='')); w.writerow(H); w.writerows(d)
R=[
('core-class-media-X-004','Class media','Content and wording','A 0-byte photo is rejected with Choose a photo up to 5 MB, which is misleading','Say the file is empty','Low','Low'),
('core-class-media-X-002','Class media','Content and wording','Saved media shows size 0.0 MB for small files','Show KB for small files','Low','Low'),
('core-class-media-X-002','Class media consent','Usability and flow','Consent failure is generic when the linked parent must approve','Say the parent must allow it in Parent Plus','Medium','Low'),
('core-feedback-observations-X-003','Post','Content and wording','The individual-note refusal does not say why','Explain the reason in the error','Low','Low'),
('core-class-media-X-034','Parent Home','Trust, privacy and safety','A copied signed link works signed-out for 60 seconds','Acceptable by design; keep the 60 s text visible','Low','Low'),
('checkins-reports-settings-SC-001','Today','Usability and flow','Tile order No data Fees collected then 27% Attendance is confusing','Group tiles with their label','Low','Medium'),
('followups-SC-011','Today','Accessibility','axe on Today flags 1 serious color-contrast and many moderate region issues','Fix contrast and add landmarks','Medium','Medium'),
('kind-checkins-V4-S-37','Check-in message','Content and wording','Message begins with the academy name on its own line','Start with the greeting','Low','Low'),
('core-class-media-X-003','Class media','Visual and prototype parity','Stale Class media saved privately notice stays next to an error','Clear the notice on a new error','Low','Low'),
('core-feedback-observations-X-002','Post','Usability and flow','A device observation draft blocks the Post form with a modal','Offer resume or discard inline','Medium','Medium'),
('followups-SC-004','Follow-ups','Usability and flow','Follow-up title silently cuts at 120 characters (QA-DEF-3401)','Show a counter','Low','Low'),
('core-class-media-X-035','Parent Home','Usability and flow','Parent withdrawal cancels a text-plus-media update entirely; the text disappears','Keep the text and drop only media','High','Medium'),
('core-class-media-X-034','Parent Home','Performance and reliability','Parent attendance times show in UTC and past classes show scheduled','Show local time and held status','Medium','Medium'),
]
w=csv.writer(open(D+'REMARKS.csv','w',newline='')); w.writerow(['test_id','screen','remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by'])
for r in R: w.writerow([r[0],r[1],r[2],r[3],r[4],r[5],r[6],'results.csv / screenshots','Claude Code Q55'])
