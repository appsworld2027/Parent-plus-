# P331: 202612254430 asks each rule once for the whole course and only then looks at the sentences. Can a rule be missed that way? Every line stands in an idea and in a tip of its course; what the new function says is
# compared with every rule asked of every idea and tip by itself, with the NEW rules. Database `new` of testing/v6/p332/pg.sh. python3 -I testing/v6/p331/course-same.py
import json,subprocess
L=[(x['course'],x['text']) for x in json.load(open('testing/v6/p331/course-lines.json'))]+[(x['course'],x['text']) for p in ('sealed','sealed-2','heldout') for x in json.load(open(f'testing/v6/p332/{p}.lines.json'))]
sql="create temp table l as select j->>0 c, j->>1 t, row_number() over (partition by j->>0 order by n) k from jsonb_array_elements($q$"+json.dumps(L)+"$q$::jsonb) with ordinality x(j,n);"+r"""
delete from l where not exists(select 1 from public.library_course q where q.id='course:'||c);
create temp table o(c text, never text[], truth text[], said text[], saidtruth text[]);
do $$ declare c0 text; b int; r record; v text[]; g text[]; g2 text[]; begin
 for c0,b in select distinct c,(k-1)/8 from l order by 1,2 loop begin
  with a as (select item_id, row_number() over (order by sort) k from public.library_course_item where course_id='course:'||c0 and list='activities')
   update public.library_course_item i set body=jsonb_set(body,'{steps}',jsonb_build_array(l.t)||(body->'steps')) from a,l where l.c=c0 and l.k=b*8+a.k and a.k<=8 and i.course_id='course:'||c0 and i.list='activities' and i.item_id=a.item_id;
  with a as (select item_id, row_number() over (order by sort) k from public.library_course_item where course_id='course:'||c0 and list='tips')
   update public.library_course_item i set body=jsonb_set(body,'{text}',to_jsonb(l.t)) from a,l where l.c=c0 and l.k=b*8+a.k and a.k<=8 and i.course_id='course:'||c0 and i.list='tips' and i.item_id=a.item_id;
  v:=coach_private.library_course_problems('course:'||c0); g:='{}'; g2:='{}';
  create temp table w as select i.item_id, coach_private.library_course_plain(concat_ws(E' \n ', body->>'title', body->>'objective',(select string_agg(x #>> '{}',E' \n ') from jsonb_path_query(body,'lax $.preparation[*]') x),(select string_agg(x #>> '{}',E' \n ') from jsonb_path_query(body,'lax $.steps[*]') x),body->>'easier',body->>'harder'),false) p from public.library_course_item i where course_id='course:'||c0 and list='activities';
  create temp table s as select coach_private.library_course_plain(body->>'text',true) p, left(body->>'text',80) t from public.library_course_item where course_id='course:'||c0 and list='tips';
  for r in select * from public.library_course_rule x where x.course_id='course:'||c0 and specialisation in ('*','-') and min_age>=99 loop
   g:=g||array(select format('%s: %s is never offered to children',item_id,r.label) from w where p ~* r.pattern and (r.unless is null or p !~* r.unless));
   if r.specialisation='*' then g2:=g2||array(select format('%s, which is never offered to children: %s',r.label,t) from s where p ~* r.pattern and (r.unless is null or p !~* r.unless)); end if; end loop;
  drop table w; drop table s;
  raise exception using errcode='P0001', message=jsonb_build_array(v,g,g2)::text;
 exception when sqlstate 'P0001' then insert into o select c0, array(select distinct x from jsonb_array_elements_text(sqlerrm::jsonb->0) x where x ~ '^\S+: .* is never offered to children$' and x ~ (select string_agg('^'||split_part(item_id,'-',1)||'-','|') from public.library_course_item where course_id='course:'||c0 and list='activities') order by 1), array(select distinct x from jsonb_array_elements_text(sqlerrm::jsonb->1) x order by 1), array(select distinct x from jsonb_array_elements_text(sqlerrm::jsonb->0) x where x ~ ', which is never offered to children: ' order by 1), array(select distinct x from jsonb_array_elements_text(sqlerrm::jsonb->2) x order by 1); end; end loop; end $$;
select (select count(*) from l)||' lines, '||count(*)||' drafts; in ideas '||sum(cardinality(truth))||' refusals, missed '||sum((select count(*) from unnest(truth) x where x <> all(never)))||', too many '||sum((select count(*) from unnest(never) x where x <> all(truth)))||'; in tips '||sum(cardinality(saidtruth))||', missed '||sum((select count(*) from unnest(saidtruth) x where x <> all(said))) from o;
select distinct x from o, unnest(never) x where x <> all(truth) limit 5;
"""
r=subprocess.run(['psql','-h','/tmp','-p','5532','-U','postgres','-d','new','-At','-q','-v','ON_ERROR_STOP=1'],input=sql,capture_output=True,text=True); print(r.stdout.strip(),r.stderr[-700:])
