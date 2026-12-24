"""Lane RTJ: accounts for the screens: a coach whose child Kabir Rao left the academy and Leela left the class; Kabir Shah is here."""
from rtj_kit import *
A=coach('ui','Ananya Rao'); b=batch(A,'Beginners'); k={n:kid(A,n,[b]) for n in['Om Patil','Mira Sen','Tara Roy','Leela Das','Kabir Rao','Joy Fernandes']}; cls(A,b,'-10 min'); cls(A,b,'1 day'); P=parent(A,[(k['Om Patil'],'Om')],'uo')
sql(f"update enrolments set starts_on=starts_on-10 where academy_id='{A.ac}'"); y=sql("select (now() at time zone 'Asia/Kolkata')::date-1")[0][0]
must(A.rpc('archive_student',target_student=k['Kabir Rao'])); must(A.rpc('archive_student',target_student=k['Joy Fernandes'])); must(A.rpc('end_enrolment',target_student=k['Leela Das'],target_batch=b,end_date=y))
ks=kid(A,'Kabir Shah',[b]); Q=parent(A,[(ks,'Kabir')],'uk')
json.dump({'coach':A.email,'ac':A.ac,'p':P.email,'q':Q.email,'b':b},open(D+'ui.json','w')); print(open(D+'ui.json').read())
