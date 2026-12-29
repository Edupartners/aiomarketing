-- Do GEO Visible balíčku přibývá úkol na hodinu měsíčně se specialistou. Nasazeno jako migrace aio_consultation_task (29. 12. 2026).
do $do$
declare d text := pg_get_functiondef('public.aio_new_project(uuid,text,numeric,uuid)'::regprocedure);
  a text := '["Kontrolní audit","Spusťte kontrolu znovu a porovnejte výsledek před a po.",1],';
begin
  if position(a in d) = 0 or position('Konzultace s klientem' in d) > 0 then raise exception 'Funkce vypadá jinak, než čekáme.'; end if;
  execute replace(d, a, a || '["Konzultace s klientem","Hodina měsíčně po dobu 3 měsíců: dotazy, vysvětlení výsledků a co dál.",3],');
end $do$;
