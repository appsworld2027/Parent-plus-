"""Lane RTS: does an old answer go away by itself when somebody else answers?"""
from rtu_kit import *
v=json.load(open(D+'doors.json')); C=login(v['inv']); A=login(v['c']); n=lambda: sql(f"select count(*) from coach_private.name_answers where user_id='{C.id}'")[0][0]
ordinary(C,'stay Mirabai',['Mirabai']); sql(f"update coach_private.name_answers set answered_at=now()-interval '3 days' where user_id='{C.id}'"); say('rows of a coach, three days old',n()); ordinary(A,'other Mirabai',['Mirabai']); say('after another coach’s answer',n()); say('timed job that clears them',sql("select count(*) from pg_proc where prosrc ~ 'name_answers' and proname <> 'v6_ordinary_words' and proname <> 'assert_names'"))
ordinary(C,'stay Mirabai 2',['Mirabai']); say('after the same coach’s next answer',n()); save('stay.txt')
