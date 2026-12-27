"""P332: writes supabase/candidates/202612254430_v6_course_care.sql out of the file 202612233000 (library_course_problems), 202612254200 (library_course_plain) and the words of src/curriculum/danger.ts, so that the app
and the database hold the same text. python3 testing/v6/p332/sql.py [md5 of plain] [md5 of problems]: without them it writes zeros, and the file then says which ones it made."""
import re, sys
C='supabase/candidates/'; a=open(C+'202612233000_v6_course_library.sql').read(); b=open(C+'202612254200_v6_course_do_not.sql').read(); ts=open('src/curriculum/danger.ts').read()
want=(sys.argv[1:]+['0'*32]*2)[:2]
def one(t,x,y):
    assert t.count(x)==1,(x[:80],t.count(x)); return t.replace(x,y)
care=re.search(r'const CARE_FORBIDDEN = /(.*)/gi;',ts)[1]; assert '(?!' not in care and '(?=' not in care
care=care.replace('\\b','\\y').replace("'","''")
i=b.index('create or replace function coach_private.library_course_plain'); plain=b[i:b.index('end $$;',i)+7]
m=re.search(r"  t := regexp_replace\(t, '\(\?:\\y\(\?:never.*?\n",plain); assert m
plain=plain.replace(m[0],"  -- Only a sentence with a \"no\" of some kind can hold one, and that is asked first: it is quick.\n  if t ~* 'never|not|n''?t|\\yno' then t := regexp_replace(t, '"+care+"', '. care_left_out \\1\\2', 'gi'); end if;\n")
i=a.index('create or replace function coach_private.library_course_problems'); p=a[i:a.index('end $$;',i)+7]
p=one(p,"  watched constant text :=","  said text := ''; done text := ''; done_words text := ''; live_said int[] := '{}'; live_done text[] := '{}'; sep constant text := E'\\n.\\n';\n  watched constant text :=")
# 1. who watches and what is needed, in every course
p=one(p,"if physical and i -> 'supervised' is distinct from 'true'::jsonb then","if i -> 'supervised' is distinct from 'true'::jsonb then")
p=one(p,"""if physical and cardinality(kit) = 0 then bad := bad || format('%s: must list its equipment, or "open floor space"', i ->> 'id'); end if;""","""if cardinality(kit) = 0 then bad := bad || format('%s: must list what is needed, or "nothing needed"', i ->> 'id'); end if;""")
p=one(p,"if physical and words !~* watched then bad := bad || format('%s: must say in words that the coach watches', i ->> 'id'); end if;","-- Where the coach reads what to do, as in the app: not in the title or in an easier way.\n      if coalesce((select string_agg(q.x #>> '{}', E'\\n') from (select jsonb_path_query(i, 'lax $.preparation[*]') union all select jsonb_path_query(i, 'lax $.steps[*]') union all select jsonb_path_query(i, 'lax $.stages[*].steps[*]')) q(x)), '') !~* watched then bad := bad || format('%s: must say in words who watches', i ->> 'id'); end if;")
# 2. each rule is asked once over the whole course first
loop=p[p.index("  for t in select x #>> '{}' from jsonb_path_query(c - array['parentQuestions'"):p.index("    plain := coach_private.library_course_plain(t, true);\n")]
first="""  -- Postgres begins every pattern anew for every sentence, so each rule is first asked once over all sentences together: a rule that finds nothing there is not asked again. (Between two sentences stands a line of its own
  -- with a full stop, so nothing can be missed: a rule never needs the end of a text. A rule that names the end of a text is always asked.) The words of a course after library_course_plain are the same in both looks.
"""+loop+"""    said := said || sep || coach_private.library_course_plain(t, true); end loop;
  foreach lst in array array['sessionTemplates','activities'] loop
    for i in select x from jsonb_array_elements(coalesce(c -> lst, '[]'::jsonb)) x loop
      if lst = 'sessionTemplates' then WORDS_T
      else WORDS_A end if;
      done_words := done_words || sep || words; done := done || sep || coach_private.library_course_plain(words, false); end loop;
  end loop;
  -- One rule after the other, both questions together: Postgres keeps 32 patterns ready, so each is made ready once.
  for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation <> '+' loop
    if r.specialisation = '*' and (r.pattern like '%$%' or said ~* r.pattern) then live_said := live_said || r.n; end if;
    if r.pattern like '%$%' or (case when r.specialisation in ('*', '-') then done else done_words end) ~* r.pattern then live_done := live_done || (r.specialisation || ':' || r.n); end if;
  end loop;
"""
# the very words the look at each item makes: a rule may reach from one part of an item into the next
ways=re.findall(r"        (words := concat_ws\(.*;)\n",p); assert len(ways)==2 and 'stages' in ways[0] and 'easier' in ways[1]
first=first.replace('WORDS_T',ways[0]).replace('WORDS_A',ways[1])
p=one(p,loop,first+loop)
# (the pattern is asked after the row is found to be live: in one WHERE Postgres is free to ask it first)
x1="""x.course_id = p_id and x.specialisation = '*' and plain ~* x.pattern and (x.unless is null or plain !~* x.unless)
        and (x.min_age"""
m=re.search(r"    for r in select \* from public\.library_course_rule x where x\.course_id = p_id and x\.specialisation = '\*' and plain ~\* x\.pattern and \(x\.unless is null or plain !~\* x\.unless\)\n        and (\(x\.min_age.*?\)) loop\n",p,re.S); assert m
p=one(p,m[0],"    for r in select * from public.library_course_rule x where x.course_id = p_id and x.specialisation = '*' and x.n = any(live_said) loop\n      continue when not (plain ~* r.pattern and (r.unless is null or plain !~* r.unless)\n        and "+m[1].replace('x.min_age','r.min_age')+");\n")
m=re.search(r"      for r in select \* from public\.library_course_rule x where x\.course_id = p_id and \((x\.specialisation in \('', '\*', '-'\) or .*?\? x\.specialisation)\) and \(case when x\.specialisation in \('\*', '-'\) then plain else words end\) ~\* x\.pattern and \(x\.unless is null or plain !~\* x\.unless\) loop\n",p); assert m
p=one(p,m[0],"      for r in select * from public.library_course_rule x where x.course_id = p_id and ("+m[1]+") and x.specialisation || ':' || x.n = any(live_done) loop\n        continue when not ((case when r.specialisation in ('*', '-') then plain else words end) ~* r.pattern and (r.unless is null or plain !~* r.unless));\n")
head=f"""-- V6 course library, two things (QA-DEF-13464, 13409, 13463; P332, 27 Dec 2026). NOT APPLIED: P331 reviews, P314 applies on parentplus-dev only.
-- 1. library_course_problems: in EVERY course an idea or lesson says who watches and what is needed. Until now only movement courses were asked; 16 others could be published with "no adult watching" and an empty list.
--    "nothing needed" is an answer, blank is not. The app asks the same (src/curriculum/guards.ts). The same function also asks each safety rule once over the whole course before it looks at every sentence: the rules
--    hold many more words since rules version 11, and Publish stays quick. The answers are the same (tests/curriculum/course-library-db.test.ts, testing/v6/p332).
-- 2. library_course_plain: more ways to forbid care are marked before the words after "do not" are left out ("do not allow the washroom until", "no need to watch the children", "no adult is needed").
-- ORDER: with or before the course files of supabase/course-seed with rules version 11. With this file and the old course files, the 16 courses cannot be published until "Load the newest courses" is pressed: what coaches
-- read now stays as it is. With the new course files and without this file everything can be published as before.
-- A list of words is never complete. The person who reads the course before Publish stays the protection.
-- Two functions are replaced, nothing else: no table, no row, no grant changes (create or replace keeps the grants). Written by testing/v6/p332/sql.py from those of 202612233000 and 202612254200 and from src/curriculum/danger.ts.
-- The file stops, and changes nothing, when a function there is neither the one before nor this one, and when the result is not exactly this one. One statement: all or nothing. May run twice. After 202612254200.
-- Way back: run the block of coach_private.library_course_problems in 202612233000_v6_course_library.sql, and the block of library_course_plain in 202612254200_v6_course_do_not.sql (without its two checks), again.
do $file$
declare r record; now_is text;
begin
  for r in select * from (values ('coach_private.library_course_plain(text,boolean)', array['af07bc20cffcc4543d85c39f18617d05', '{want[0]}']), ('coach_private.library_course_problems(text)', array['@PROBLEMS@', '{want[1]}'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

"""
tail=f"""

  for r in select * from (values ('coach_private.library_course_plain(text,boolean)', '{want[0]}'), ('coach_private.library_course_problems(text)', '{want[1]}')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % is not as this file writes it (%)', r.f, now_is; end if;
  end loop;
end $file$;
"""
import hashlib
body=lambda f: f[f.index('$$')+2:f.rindex('$$')]
md=lambda f: hashlib.md5(body(f).encode()).hexdigest()
old=a[i:a.index('end $$;',i)+7]; out=(head+plain+'\n\n'+p+tail).replace('@PROBLEMS@',md(old)).replace('0'*32,'')
h=[md(plain),md(p)]
if want!=h: # one pass more, with the numbers of this very text
    out=(head.replace(want[0],h[0],1).replace(want[1],h[1],1)+plain+'\n\n'+p+tail.replace(want[0],h[0],1).replace(want[1],h[1],1)).replace('@PROBLEMS@',md(old))
open(C+'202612254430_v6_course_care.sql','w').write(out); print('plain',h[0],'problems',h[1],'before',md(old))
