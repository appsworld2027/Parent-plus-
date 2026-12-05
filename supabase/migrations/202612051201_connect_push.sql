-- Lane L3 (families), 5 Dec 2026. ADDITIVE ONLY. Apply to parentplus-dev only, after 202612051200.
-- Connect-time push: when a coach approves a connection and held updates are delivered, the parent's browsers get the
-- content-free alert once. Returns browser subscriptions only (never child content); service role only; at most once an hour per link.
begin;
alter table public.parent_coach_links add column if not exists connect_push_at timestamptz;

create or replace function public.connect_push_targets(target_link uuid)
returns table(endpoint text, p256dh text, auth text) language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from public.parent_coach_links where id=target_link and active for update;
  if not found then return; end if;
  if l.connect_push_at is not null and l.connect_push_at > clock_timestamp() - interval '1 hour' then return; end if;
  if not exists(select 1 from public.parent_feedback_handoffs h where h.academy_id=l.academy_id and h.student_id=l.student_id and h.state='available_to_parent') then return; end if;
  update public.parent_coach_links set connect_push_at=clock_timestamp() where id=target_link;
  return query select distinct s.endpoint, s.p256dh, s.auth from public.push_subscriptions s where s.user_id=l.parent_user_id;
end $$;
revoke all on function public.connect_push_targets(uuid) from public,anon,authenticated;
grant execute on function public.connect_push_targets(uuid) to service_role;

do $$ begin if to_regclass('coach_private.schema_migrations') is not null then insert into coach_private.schema_migrations(version) values('202612051201') on conflict do nothing; end if; end $$;
notify pgrst,'reload schema';
commit;
