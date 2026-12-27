import subprocess,itertools,glob,hashlib,sys
A='/home/user/Parent-plus-/supabase/candidates/'
F={k:glob.glob(A+'20261225'+k+'_*')[0] for k in('4400','4410','4430','4450')}
def q(db,*a):
    r=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1','-qAt',*a],capture_output=True,text=True);return r.stdout,r.stderr
STATE="""select 'f',n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')||p.proowner::regrole::text) from pg_proc p join pg_namespace n on n.oid=pronamespace where nspname in('public','coach_private') and prokind='f'
union all select 'c',c.oid::regclass::text,md5(coalesce(relacl::text,'')||relkind::text||relrowsecurity::text||coalesce((select string_agg(attname::text||atttypid::regtype::text||attnotnull::text||coalesce(attacl::text,''),',' order by attnum) from pg_attribute where attrelid=c.oid and attnum>0 and not attisdropped),'')) from pg_class c join pg_namespace n on n.oid=relnamespace where nspname in('public','coach_private')
union all select 't',tgrelid::regclass::text||tgname,md5(pg_get_triggerdef(oid)) from pg_trigger where not tgisinternal
union all select 'p',polrelid::regclass::text||polname,md5(coalesce(pg_get_expr(polqual,polrelid),'')||coalesce(pg_get_expr(polwithcheck,polrelid),'')) from pg_policy order by 1,2"""
def st(db): return dict((l.rsplit('|',1)) for l in q(db,'-c',STATE)[0].splitlines())
print(q("postgres","-c",STATE)[1]);base=st('postgres');print('base',len(base));assert len(base)>500;seen={}
touched={}
for k in F:
    q('template1','-c','drop database if exists o','-c','create database o template postgres')
    e=q('o','-f',F[k])[1];s=st('o');touched[k]={x for x in s if s[x]!=base.get(x)}|{x for x in base if x not in s};print(k,'alone','ERR '+e[:200] if 'ERROR' in e else 'ok',sorted(touched[k]))
for a,b in itertools.combinations(F,2): print(a,b,'share',touched[a]&touched[b])
for o in itertools.permutations(F):
    q('template1','-c','drop database if exists o','-c','create database o template postgres');bad=[]
    for k in o+o:   # and all once more
        e=q('o','-f',F[k])[1]
        if 'ERROR' in e: bad.append((k,e.split('ERROR')[1][:120]))
    s=st('o');h=hashlib.md5(repr(sorted(s.items())).encode()).hexdigest()[:8];seen.setdefault(h,s);print(' '.join(o),h,bad)
print('states',len(seen))
