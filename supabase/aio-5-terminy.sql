-- Datum zakázky a předpokládané dokončení. Nasazeno jako migrace aio_project_dates (29. 12. 2026).
begin;
alter table public.aio_projects add column started_on date not null default current_date, add column due_on date;
alter table public.aio_projects add constraint aio_projects_terminy check (due_on >= started_on);
create function public.aio_new_project(p_client uuid, p_service text, p_price numeric, p_ambassador uuid, p_start date, p_due date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if p_due < p_start then raise exception 'Dokončení nemůže být dřív než datum zakázky.'; end if;
  v := public.aio_new_project(p_client, p_service, p_price, p_ambassador);
  update public.aio_projects set started_on = coalesce(p_start, current_date), due_on = p_due where id = v;
  return v;
end $$;
revoke all on function public.aio_new_project(uuid, text, numeric, uuid, date, date) from public, anon;
grant execute on function public.aio_new_project(uuid, text, numeric, uuid, date, date) to authenticated, service_role;
commit;
