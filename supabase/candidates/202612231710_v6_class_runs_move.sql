-- CANDIDATE (P274, V6 lane W3; review P267 of #734). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612231700_v6_class_runs.
-- WHY: class_runs points at its class date together with the batch, so a class that had been started could not be moved to another
--   batch: the save failed with 23503. Attendance already saved still blocks a move, as before; this changes nothing about that.
-- WHAT (additive): the same link, now following the class date when its batch changes.
-- ROLLBACK: run the block below without "on update cascade".
do $$ declare n text; begin
  for n in select conname from pg_constraint where conrelid = 'public.class_runs'::regclass and contype = 'f' and confrelid = 'public.class_sessions'::regclass loop
    execute format('alter table public.class_runs drop constraint %I', n);
  end loop;
end $$;
alter table public.class_runs add constraint class_runs_session_fk foreign key (session_id, academy_id, batch_id)
  references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade;
