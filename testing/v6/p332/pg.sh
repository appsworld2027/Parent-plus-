#!/bin/bash
# P332: the course library in a plain PostgreSQL 16 (port 5532, socket /tmp), with every course loaded, and how long the check of each course takes. bash testing/v6/p332/pg.sh <database> <commit or "now" for the course files> <with4430: yes|no>
set -e; D=$1; Q="psql -h /tmp -p 5532 -U postgres -v ON_ERROR_STOP=1 -q -At"; $Q -c "drop database if exists $D" -c "create database $D"; Q="$Q -d $D"
at() { if [ "$2" = now ]; then cat "$1"; else git show "$2:$1"; fi; }
{ cat tests/fixtures/supabase-base.sql; for f in $(ls supabase/migrations | sort | awk '$0 <= "202611160014_verified_parent_connections.sql"'); do cat supabase/migrations/$f; echo; done; } | ${Q/ON_ERROR_STOP=1/ON_ERROR_STOP=0} -o /dev/null 2>/dev/null || true
for f in 202611270022_verified_email_gate 202611270023_provider_verification 202612131800_coach_persona 202612141820_session_plans 202612141870_pack_codes_skating_martial_arts 202612160109_coach_persona_language 202612160700_coach_persona_teaching_fields 202612181000_coach_persona_profile_saved 202612231000_content_library 202612231100_copy_admin 202612233000_v6_course_library 202612233010_v6_course_codes 202612254200_v6_course_do_not $( [ "$3" = yes ] && echo 202612254430_v6_course_care 202612254430_v6_course_care ); do $Q -o /dev/null -f supabase/candidates/$f.sql 2>/dev/null || { echo "stopped at $f"; exit 1; }; done
for f in $(ls supabase/course-seed); do at supabase/course-seed/$f $2 | $Q -o /dev/null; done
$Q -c "select 'functions '||string_agg(proname||' '||md5(prosrc), ', ') from pg_proc where proname in ('library_course_plain','library_course_problems')"
$Q <<'S'
do $$ declare c text; t timestamptz; r text[]; s text := ''; total numeric := 0; ms numeric; worst numeric := 0; n int := 0; begin
  for c in select id from public.library_course where id like 'course:%' order by id loop t := clock_timestamp(); r := coach_private.library_course_problems(c); ms := extract(epoch from clock_timestamp()-t)*1000; total := total+ms; worst := greatest(worst, ms); n := n + cardinality(r); s := s || format('%s %s ms %s; ', c, round(ms), cardinality(r)); end loop;
  raise notice '%', s; raise notice 'all: % ms, worst %, problems %', round(total), round(worst), n; end $$;
S
