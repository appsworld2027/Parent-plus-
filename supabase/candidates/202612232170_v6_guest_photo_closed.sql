-- P266 on #778, V6-R-44: the V6 parent page shows a drawn character, not the coach's photo, yet storage still let every visitor, signed in or not, list the
-- bucket coach-photos and open the photo of every shared page. That rule goes. A coach still reads their own photo through coach_photos_read_own, and still
-- writes and deletes only in their own folder. No file, table or row changes. Safe to run twice; does nothing where there is no storage schema.
-- A signed link made before this file keeps working until it ends (one hour). With V6 off the earlier parent page shows no photo.
-- Apply after 202612160300_photo_guard.sql, together with 202612232160.
-- ROLLBACK: create policy coach_photos_read as in 202612160300_photo_guard.sql.
do $$ begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists coach_photos_read on storage.objects';
  end if;
end $$;
