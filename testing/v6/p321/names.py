from db import *
o=person('Meera'); a=academy(o); mine=batch(a,'Weekend'); other=batch(a,'Evening')
for n in ('Zarina Shaikh','Kabir Rao','Tanvi Joshi'): kid(a,n,other)
kid(a,'Diya Sen',mine); c=coach_in(o,a,mine)
print('13709 coach sees children:',run('select name from public.students',c)[1])
COMMON='Aarav Vivaan Aditya Vihaan Arjun Reyansh Ayaan Krishna Ishaan Rudra Ananya Diya Pari Saanvi Aadhya Kiara Myra Anika Navya Riya Kabir Zoya Zarina Farhan Tanvi Sana Rohan Meera Dev Nisha'.split()
out=[]
for i in range(0,30,5): out.append(run(f"select public.v6_words_to_ask('{mine}',null,'{' '.join(x+'qz' for x in COMMON[i:i+5])}')",c))
print('13709 guesses, 5 words a call:',out)
print('13709 1,001 letters:',run(f"select public.v6_words_to_ask('{mine}',null,'{'a '*600}')",c))
n=0
for i in range(40):
    r=run(f"select public.v6_words_to_ask('{mine}',null,'Zarinaqz')",c)
    if not r[0]: print('13709 stopped after',i+6,'calls:',r[1]); break
print('13709 a class of others:',run(f"select public.v6_words_to_ask('{other}',null,'Zarina')",c))
print('13540 with children who left')
o2=person('Asha'); a2=academy(o2); b2=batch(a2,'Beginners'); kid(a2,'Mira',b2)
for n in ('Joy','Rose','Will','May'): kid(a2,n,None,True)
for t in ('It was a joy to teach today','We will paint roses next week','Will you bring crayons? May we start at 5?','Joy sang well','You may bring a friend on Wed 5 May'): print('  ',t,'->',run(f"select public.v6_words_to_ask('{b2}',null,'{t}')",o2), '| check:',run(f"select certain,ask from coach_private.name_check('{t}',array['Joy','Rose','Will','May'])"))
print('13723',[ (t,run(f"select certain,ask from coach_private.name_check('{t}',array['{n}'])")[1]) for t,n in (('The hall will be closed on Friday','परी गुप्ता'),('Send a photo of the home practice','Mira Sen'),('Remember to stretch before bed','वेद'))])
for jit in ('on','off'):
    ts=[]
    for i in range(6): t=time.time(); must(run(f"set jit={jit}; select * from coach_private.name_check('The class painted a river with Kabir and Diya number {i}',array['Kabir Rao','Diya Sen'])")); ts.append(round(time.time()-t,3))
    print('13621 jit',jit,ts, run('show jit')[1])
print('13621 setting',run("select proname,proconfig from pg_proc where proname='name_check'")[1])
