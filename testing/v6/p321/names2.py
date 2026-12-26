from db import *
o=person('Asha'); a=academy(o); b=batch(a,'Beginners'); kid(a,'Mira Rao',b)
for n in ('Joy','Rose','Will','May'): kid(a,n,None,True)
for t in ('It was a joy to teach today','We will paint roses next week','Will you bring crayons? May we start at 5?','Joy sang well','Rose has a new brush','You may bring a friend on Wed 5 May','Mira sang well'):
    print(t,'| check with the left mark:',run(f"select certain,ask from coach_private.name_check('{t}',array[E'\\u0002Joy',E'\\u0002Rose',E'\\u0002Will',E'\\u0002May','Mira Rao'])")[1],'| class message:',run(f"select public.post_class_announcement('{b}','{t}')",o))
