-- Nastavení Google Analytics je součástí GEO Visible balíčku. Nasazeno jako migrace aio_analytics_in_package (29. 12. 2026).
do $do$
declare d text := pg_get_functiondef('public.aio_new_project(uuid,text,numeric,uuid)'::regprocedure);
  a text := '["Kontrolní audit","Spusťte kontrolu znovu a porovnejte výsledek před a po.",1],';
begin
  if position(a in d) = 0 or position('jen když na webu ještě není' in d) > 0 then raise exception 'Funkce vypadá jinak, než čekáme.'; end if;
  execute replace(d, a, '["Založení měření","Google Analytics a souhlas s cookies, jen když na webu ještě není. Účet patří klientovi.",2],["Měření kliknutí","Telefon, e-mail, mapa a formulář.",2],' || a);
end $do$;
