# P335: a TRY of the repair of G5, on a copy named qa2 of the throwaway database. Not reviewed as a file to apply.
import subprocess
def sql(q,db='qa2'):
    p=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d',db,'-qAt','-v','ON_ERROR_STOP=1'],input=q,capture_output=True,text=True); assert p.returncode==0,p.stderr; return p.stdout
def sub(f,pairs):
    d=sql(f"select pg_get_functiondef('{f}'::regprocedure)")
    for a,b in pairs: assert d.count(a)==1,(f,a,d.count(a)); d=d.replace(a,b)
    sql(d)
sub('coach_private.name_guesses(int)',[("""
      + (select count(distinct w) from coach_private.name_questions q, unnest(q.words) w where q.user_id = auth.uid() and q.asked_at >= now() - interval '24 hours')""","")])
NEW="(select count(distinct nw)::int from unnest({0}) nw where nw <> all (array(select x from coach_private.name_questions q, unnest(q.words) x where q.user_id = auth.uid() and q.asked_at >= now() - interval '24 hours')))"
sub('coach_private.free_page_slug(uuid)',[("then insert into coach_private.name_questions","then perform coach_private.name_guesses("+NEW.format("array[coach_private.name_word_hash(p_user::text, nm)]")+"); insert into coach_private.name_questions")])
sub('public.v6_words_to_ask(uuid,uuid,text)',[("  insert into coach_private.name_questions","  perform coach_private.name_guesses("+NEW.format("far")+");\n  insert into coach_private.name_questions"),
  ("spent - cardinality(told) + cardinality(array(select unnest(told) union select unnest(far))) > 20","coach_private.name_guesses() > 20")])
