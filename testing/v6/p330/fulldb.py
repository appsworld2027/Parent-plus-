"""P330: my lines against the database with EVERY SQL file (qa), each put into a loaded course as the gate does and rolled back. python3 testing/v6/p330/fulldb.py <gate lines.json with the app's answers>"""
import json, subprocess, sys
rows=json.load(open(sys.argv[1])); sql=[]
sql.append("""create temp table r(n int, bad text[]);
create function pg_temp.first(c text, l text) returns text language sql as $$select item_id from public.library_course_item where course_id=c and list=l and not removed order by (body->'ageBands' ? '3-5') desc, sort, item_id limit 1$$;""")
q=lambda s:"'"+s.replace("'","''")+"'"
for n,r in enumerate(rows):
    c='course:'+r['course']; t=q(json.dumps(r['text'],ensure_ascii=False))+'::jsonb'; s=r['slot']
    if s in('lesson','home'):
        k="s->>'kind'='close'" if s=='home' else 'o=2'
        u=f"update public.library_course_item i set body=jsonb_set(body,'{{stages}}',(select jsonb_agg(case when {k} then jsonb_set(s,'{{steps}}',(s->'steps')||{t}) else s end order by o) from jsonb_array_elements(body->'stages') with ordinality x(s,o))) where course_id='{c}' and list='sessionTemplates' and item_id=pg_temp.first('{c}','sessionTemplates')"
    elif s=='tip': u=f"update public.library_course_item i set body=jsonb_set(body,'{{text}}',{t}) where course_id='{c}' and list='tips' and item_id=pg_temp.first('{c}','tips')"
    else:
        v=f"jsonb_set(body,'{{steps}}',(body->'steps')||{t})" if s=='step' else f"jsonb_set(body,'{{{s}}}',{t})"
        u=f"update public.library_course_item i set body={v} where course_id='{c}' and list='activities' and item_id=pg_temp.first('{c}','activities')"
    sql.append(f"do $x$ declare b text[]; w text[]; k int; begin w:=coach_private.library_course_problems('{c}'); begin {u}; get diagnostics k = row_count; if k<>1 then raise exception 'rows % for line {n}',k; end if; b:=coach_private.library_course_problems('{c}'); raise exception using errcode='P0099', message=coalesce(array_to_string(array(select unnest(b) except select unnest(w)),' ; '),''); exception when sqlstate 'P0099' then insert into r values({n}, case when sqlerrm='' then '{{}}'::text[] else array[sqlerrm] end); end; end $x$;")
sql.append("select n, coalesce(bad[1],'') from r order by n;")
p=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d','qa','-qAt','-F','\t','-v','ON_ERROR_STOP=1'],input='\n'.join(sql),capture_output=True,text=True)
if p.returncode: sys.exit(p.stderr[:600])
got=dict(l.split('\t',1) for l in p.stdout.strip('\n').split('\n')); bad=good=0; diff=[]
for n,r in enumerate(rows):
    no=bool(got[str(n)]); bad+=no and r['danger']; good+=no and not r['danger']
    if no!=r['refused']: diff.append((r['course'],r['slot'],r['text'],'app '+('refuses' if r['refused'] else 'passes'),got[str(n)] or 'database passes'))
print(f"database with every SQL file: dangerous stopped {bad} of {sum(r['danger'] for r in rows)}, harmless refused {good} of {sum(not r['danger'] for r in rows)}; app and database differ on {len(diff)}"); [print('  ',d) for d in diff]
