-- Nasazeno jako migrace aio_profile_photo (29. 12. 2026). Spouští se po aio-2-prehled-a-lide.sql.
-- Malá fotka přímo v profilu: ven se dostane jen přes aio_people, tedy až po schválení a se souhlasem
begin;
alter table public.aio_profiles add column photo text check (length(photo) <= 60000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$');
drop function public.aio_people();
create function public.aio_people() returns table (full_name text, skill text, course text, course_year int, portfolio_url text, photo text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.skill, p.course, p.course_year, p.portfolio_url, p.photo from public.aio_profiles p
  where p.role = 'absolvent' and p.status = 'schvaleny' and p.public_profile order by (p.photo is null), p.created_at limit 300;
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
    public_profile = coalesce((p->>'public_profile')::boolean, public_profile),
    photo = case when p ? 'photo' then nullif(p->>'photo','') else photo end
  where user_id = auth.uid();
$$;
commit;
