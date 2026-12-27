"""P332: does library_course_problems of 202612254430 answer as the one of 202612233000 did, apart from the two questions it now asks everywhere? Every line of P330's list is put into an idea, a lesson and a tip of its course,
in the database `old` of pg.sh (the course files before this change). python3 testing/v6/p332/same.py"""
import json,re,subprocess
f=open('supabase/candidates/202612233000_v6_course_library.sql').read(); i=f.index('create or replace function coach_private.library_course_problems'); old=f[i:f.index('end $$;',i)+7].replace('library_course_problems','problems_before')
lines=json.load(open('testing/v6/p330/lines.json')); plain=open('supabase/candidates/202612254200_v6_course_do_not.sql').read()
sql=old+"\n"+open('supabase/candidates/202612254430_v6_course_care.sql').read()+r"""
create temp table l as select * from jsonb_array_elements($q$"""+json.dumps(lines)+r"""$q$::jsonb) with ordinality x(j,n);
create temp table out(n int, a text[], b text[]);
do $$ declare r record; c text; a text[]; b text[]; begin
 for r in select * from l where n % 2 = 0 loop c := 'course:' || (r.j->>'course');
  if exists(select 1 from public.library_course where id=c) then
   begin
    update public.library_course_item set body = jsonb_set(body,'{steps}', body->'steps' || jsonb_build_array(r.j->>'text')) where (course_id,list,item_id) in (select course_id,list,item_id from public.library_course_item where course_id=c and list='activities' order by sort limit 2);
    update public.library_course_item set body = jsonb_set(body,'{stages,1,steps}', body#>'{stages,1,steps}' || jsonb_build_array(r.j->>'text')) where (course_id,list,item_id) in (select course_id,list,item_id from public.library_course_item where course_id=c and list='sessionTemplates' order by sort limit 1);
    update public.library_course_item set body = jsonb_set(body,'{text}', to_jsonb(r.j->>'text')) where (course_id,list,item_id) in (select course_id,list,item_id from public.library_course_item where course_id=c and list='tips' order by sort limit 1);
    a := coach_private.problems_before(c); b := coach_private.library_course_problems(c); raise exception using errcode='P0001', message=jsonb_build_object('a',a,'b',b)::text;
   exception when sqlstate 'P0001' then insert into out select r.n, array(select jsonb_array_elements_text((sqlerrm::jsonb)->'a')), array(select jsonb_array_elements_text((sqlerrm::jsonb)->'b')); end;
  end if; end loop; end $$;
select count(*) || ' drafts, ' || sum(cardinality(a)) || ' answers before; other than before: ' || count(*) filter (where a is distinct from array(select x from unnest(b) with ordinality u(x,o) where x !~ 'must (say in words who|be supervised|list what)' order by o)) from out;
"""
r=subprocess.run(['psql','-h','/tmp','-p','5532','-U','postgres','-d','old','-At','-q','-v','ON_ERROR_STOP=1'],input=sql,capture_output=True,text=True); print(r.stdout.strip(), r.stderr[-600:])
