"""Lane RTH, QA-DEF-13515, neighbour: does the database hand out the held course? Local services only."""
from rth_kit import *
for t in ('library_course','library_course_item','library_course_release','library_course_rule'):
    print(t, sql(f"select count(*), count(*) filter (where to_jsonb(x)::text ilike '%swimming%'), min(to_jsonb(x)::text) from {t} x")[0][:2], [c[0] for c in sql(f"select column_name from information_schema.columns where table_name='{t}' order by ordinal_position")])
u=U(json.load(open(D+'state.json'))['coach'])
for who,x in (('signed out',Anon()),('coach',u)):
    for t in ('library_course','library_course_item','library_course_release','library_course_rule'):
        r=x.get(t); s=json.dumps(r[1]); print(who,t,r[0],len(r[1]) if isinstance(r[1],list) else r[1],'swim words',len(re.findall('Hello, water|Front crawl arms|Glide and kick',s)))
print(sql("select proname from pg_proc where proname like '%course%'"))
