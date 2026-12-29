-- Soukromé štítky a poznámky správce ke specialistům. Vlastní tabulka: profil si specialista čte celý, tohle vidět nesmí.
-- Nasazeno jako migrace aio_admin_notes (29. 12. 2026).
begin;
create table public.aio_admin_notes (
  user_id uuid primary key references public.aio_profiles(user_id) on delete cascade,
  tags text[] not null default '{}' check (cardinality(tags) <= 20 and length(array_to_string(tags, ',')) <= 600),
  note text check (length(note) <= 4000),
  updated_at timestamptz not null default now()
);
alter table public.aio_admin_notes enable row level security;
revoke all on public.aio_admin_notes from anon, authenticated;
grant select, insert, update, delete on public.aio_admin_notes to authenticated;
grant all on public.aio_admin_notes to service_role;
create policy aio_spravce on public.aio_admin_notes for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
commit;
