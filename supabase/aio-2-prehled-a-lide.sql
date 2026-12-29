-- Nasazeno jako migrace aio_leads_and_public_people (29. 12. 2026). Spouští se po aio.sql.
begin;
-- E-maily lidí, kteří si z úvodní stránky stáhli přehled služeb
create table public.aio_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  marketing boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index aio_leads_email on public.aio_leads (lower(email));
alter table public.aio_leads enable row level security;
revoke all on public.aio_leads from anon, authenticated;
grant select, delete on public.aio_leads to authenticated;
grant all on public.aio_leads to service_role;
create policy aio_spravce on public.aio_leads for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Volá se bez přihlášení. Nic nevrací, takže nejde zjistit, kdo v seznamu je. Souhlas s novinkami jen přidává.
create function public.aio_lead(p_email text, p_marketing boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_email is null or length(p_email) > 200 or trim(p_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then raise exception 'E-mail nemá správný tvar.'; end if;
  delete from public.aio_leads where created_at < now() - interval '1 year';
  if (select count(*) from public.aio_leads where created_at > now() - interval '1 day') >= 500 then return; end if;
  insert into public.aio_leads (email, marketing) values (lower(trim(p_email)), coalesce(p_marketing, false))
  on conflict (lower(email)) do update set marketing = public.aio_leads.marketing or excluded.marketing;
end $$;
revoke all on function public.aio_lead(text, boolean) from public;
grant execute on function public.aio_lead(text, boolean) to anon, authenticated, service_role;

-- Veřejný přehled lidí: jen schválení absolventi, kteří to v profilu sami zapnuli, a jen bez kontaktů
alter table public.aio_profiles add column public_profile boolean not null default false;
create function public.aio_people() returns table (full_name text, skill text, course text, course_year int, portfolio_url text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.skill, p.course, p.course_year, p.portfolio_url from public.aio_profiles p
  where p.role = 'absolvent' and p.status = 'schvaleny' and p.public_profile order by p.created_at limit 300;
$$;
revoke all on function public.aio_people() from public;
grant execute on function public.aio_people() to anon, authenticated, service_role;

create or replace function public.aio_update_profile(p jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.aio_profiles set
    full_name = trim(p->>'full_name'), phone = nullif(trim(p->>'phone'),''), course = nullif(trim(p->>'course'),''),
    course_year = nullif(p->>'course_year','')::int, skill = nullif(trim(p->>'skill'),''),
    hours_week = nullif(p->>'hours_week','')::int, wants_calls = coalesce((p->>'wants_calls')::boolean, false),
    portfolio_url = nullif(trim(p->>'portfolio_url'),''),
    public_profile = coalesce((p->>'public_profile')::boolean, public_profile)
  where user_id = auth.uid();
$$;
commit;

-- Na ostré databázi (pg_cron) se staré e-maily mažou každou noc:
-- select cron.schedule('aio-leads-mazani', '17 3 * * *', $$delete from public.aio_leads where created_at < now() - interval '1 year'$$);
