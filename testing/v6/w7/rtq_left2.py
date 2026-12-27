from rtq_kit import *
v=json.load(open(D+'left.json')); O=login(v['c']); O.ac=v['ac']
for n in ('Will Roy','May Lobo'): O.rpc('archive_student',target_student=kid(O,n,[v['a']]))
for t in ('It was a joy to teach today','We will paint roses next week','Will you bring crayons? May we start at 5?','Will you bring crayons?','May we start at 5?','You may bring a friend'): say(t,'|',sql(f"select coach_private.text_names_child($q${t}$q$,coach_private.child_names('{O.ac}'::uuid,'{{}}'::uuid[]))")[0][0])
# last day today, yesterday, for a child with one class: what the family reads
D0=lambda k: sql(f"select (now() at time zone 'Asia/Kolkata')::date-{k}")[0][0]
for k in (0,1):
    i=kid(O,f'Hemal {k}x Pathak',[v['b']]); p=parent(O,[(i,'H')],f'hm{k}'); sql(f"update enrolments set starts_on=starts_on-20 where student_id='{i}'"); r=lambda: sorted(x['body'] for x in p.rpc('get_parent_announcements')[1]); a=r(); e=O.rpc('end_enrolment',target_student=i,target_batch=v['b'],end_date=D0(k)); say('last day',k,'days ago | before',a,'| ended',e[0],'| reads',r(),'| today',len(p.rpc('get_parent_today_signals')[1]),'| connection',len(p.rpc('get_parent_coach_connections')[1]))
z=W(v['zp']); f=[x['id'] for x in z.get('family_children')[1]]; say('Zoya’s family, attendance asked',z.rpc('get_parent_attendance_sessions',target_child=f[0],target_day=D0(6))[:2] if f else f); save('left2.txt')
kp=W(v['kp']); f=[x['id'] for x in kp.get('family_children')[1]]; say('Kabir’s family (still in the other class), the day 6 days ago',kp.rpc('get_parent_attendance_sessions',target_child=f[0],target_day=D0(6)))
say('links',sql(f"select s.name,l.active,l.coach_approved_at is not null,s.archived_at is not null from parent_coach_links l join students s on s.id=l.student_id where l.academy_id='{O.ac}'"))
C=coach('of','Asha Verma'); q=batch(C,'Beginners'); show(q); cls(C,q,'1 day'); x={**PAGE,'activity':'Tulip art'}
C.rpc('ensure_coach_page_draft',p_activity='Tulip art',p_about='Patient drawing lessons for children',p_age_group='6 to 10',p_area='Indiranagar',p_price_note=''); C.rpc('save_coach_page_v2',p=x); say('published',publish(C)[0]); kid(C,'Tulip Iyer',[q]); m=C.rpc('get_my_coach_page')[1]; say('activity names a child | server',m['status'],m['removed']); json.dump({'c':C.email},open(D+'off.json','w')); save('left2.txt')
