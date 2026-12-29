-- Místo měsíční péče jen report: 6 měsíců zdarma, potom 199 Kč. Nasazeno jako migrace aio_monthly_report (29. 12. 2026).
do $do$
declare d text := pg_get_functiondef('public.aio_new_project(uuid,text,numeric,uuid)'::regprocedure);
  a text := '''Měsíční péče a report'''; b text := ',["Drobné úpravy webu","Nejvýš 30 minut podle reportu nebo přání klienta.",0.5]';
begin
  if position(a in d) = 0 or position(b in d) = 0 then raise exception 'Funkce vypadá jinak, než čekáme.'; end if;
  execute replace(replace(d, a, '''Měsíční report'''), b, '');
end $do$;
