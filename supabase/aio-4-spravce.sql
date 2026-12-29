-- Správce vidí i weby zkontrolované bez registrace. Otisk IP adresy zůstává skrytý i jemu.
begin;
grant select (id, url, score, created_at) on public.aio_audit_runs to authenticated;
create policy aio_spravce on public.aio_audit_runs for select to authenticated using ((select public.is_admin()));
commit;
