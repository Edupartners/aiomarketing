-- Garanti: lektoři, kteří hlídají kvalitu. Profil si vyplní sami, garantem je dělá jen správce.
begin;
alter table public.aio_profiles add column garant boolean not null default false;
alter table public.aio_profiles add column bio text check (length(bio) <= 700);

create or replace function public.aio_people() returns table (full_name text, skill text, course text, course_year int, portfolio_url text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.skill, p.course, p.course_year, p.portfolio_url from public.aio_profiles p
  where p.role = 'absolvent' and p.status = 'schvaleny' and p.public_profile and not p.garant order by p.created_at limit 300;
$$;

create function public.aio_garanti() returns table (full_name text, skill text, bio text, portfolio_url text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.skill, p.bio, p.portfolio_url from public.aio_profiles p
  where p.role = 'absolvent' and p.status = 'schvaleny' and p.public_profile and p.garant order by p.created_at limit 60;
$$;
revoke all on function public.aio_garanti() from public;
grant execute on function public.aio_garanti() to anon, authenticated, service_role;

create or replace function public.aio_update_profile(p jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.aio_profiles set
    full_name = trim(p->>'full_name'), phone = nullif(trim(p->>'phone'),''), course = nullif(trim(p->>'course'),''),
    course_year = nullif(p->>'course_year','')::int, skill = nullif(trim(p->>'skill'),''),
    hours_week = nullif(p->>'hours_week','')::int, wants_calls = coalesce((p->>'wants_calls')::boolean, false),
    portfolio_url = nullif(trim(p->>'portfolio_url'),''),
    public_profile = coalesce((p->>'public_profile')::boolean, public_profile),
    bio = case when p ? 'bio' then nullif(trim(p->>'bio'),'') else bio end
  where user_id = auth.uid();
$$;
commit;
