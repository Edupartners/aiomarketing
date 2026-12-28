-- AIO marketing 2.0: tabulky, práva a funkce.
-- Běží ve stejném projektu Supabase jako micek.academy. Vše má předponu aio_,
-- tabulek ani funkcí akademie se nedotýká (jen čte public.is_admin()).
begin;

create table public.aio_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('absolvent','klient')),
  status text not null default 'ceka' check (status in ('ceka','schvaleny','pozastaveny')),
  full_name text not null check (length(full_name) between 2 and 120),
  email text not null,
  phone text check (length(phone) <= 40),
  course text check (length(course) <= 160),
  course_year int check (course_year between 2011 and 2100),
  skill text check (length(skill) <= 80),
  hours_week int check (hours_week between 0 and 60),
  wants_calls boolean not null default false,
  portfolio_url text check (portfolio_url ~* '^https?://' and length(portfolio_url) <= 300),
  terms_version text not null,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.aio_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  company text not null check (length(company) between 2 and 160),
  web text check (length(web) <= 300),
  contact_name text check (length(contact_name) <= 120),
  email text check (length(email) <= 200),
  phone text check (length(phone) <= 40),
  note text check (length(note) <= 2000),
  goal text check (length(goal) <= 80),
  brought_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.aio_audits (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.aio_clients(id) on delete cascade,
  url text not null,
  score int not null check (score between 0 and 100),
  items jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- Výsledky veřejné kontroly webu. Čte a zapisuje jen serverová funkce aio-audit, po 30 dnech se mažou.
create table public.aio_audit_runs (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  score int not null,
  items jsonb not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index on public.aio_audit_runs (created_at);
create index on public.aio_audit_runs (ip_hash, created_at);
alter table public.aio_audit_runs enable row level security;
revoke all on public.aio_audit_runs from anon, authenticated;
grant all on public.aio_audit_runs to service_role;

create table public.aio_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.aio_clients(id) on delete cascade,
  kind text not null check (kind in ('audit','report')),
  title text not null,
  path text not null,
  created_at timestamptz not null default now()
);

create table public.aio_projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.aio_clients(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  people_pct numeric(5,2) not null default 70 check (people_pct between 0 and 100),
  ambassador uuid references auth.users(id) on delete set null,
  status text not null default 'bezi' check (status in ('bezi','hotovo','zaplaceno')),
  created_at timestamptz not null default now()
);

create table public.aio_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.aio_projects(id) on delete cascade,
  title text not null,
  description text,
  estimate_h numeric(6,2) not null default 1 check (estimate_h > 0),
  status text not null default 'volne' check (status in ('volne','dela','kontrola','hotovo')),
  assignee uuid references auth.users(id) on delete set null,
  approved_h numeric(6,2) check (approved_h >= 0),
  review_note text,
  sort int not null default 0
);

create table public.aio_time (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.aio_tasks(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  hours numeric(5,2) not null check (hours > 0 and hours <= 24),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now()
);

create table public.aio_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.aio_clients(id) on delete cascade,
  author uuid references auth.users(id) on delete set null,
  author_name text not null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.aio_interests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.aio_clients(id) on delete cascade,
  service text not null check (length(service) <= 120),
  created_at timestamptz not null default now(),
  unique (client_id, service)
);

create index on public.aio_clients (brought_by);
create index on public.aio_audits (client_id);
create index on public.aio_documents (client_id);
create index on public.aio_projects (client_id);
create index on public.aio_projects (ambassador);
create index on public.aio_tasks (project_id);
create index on public.aio_tasks (assignee);
create index on public.aio_time (task_id);
create index on public.aio_time (user_id);
create index on public.aio_messages (client_id);

-- Pomocné funkce pro práva
create function public.aio_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.aio_profiles where user_id = auth.uid() and role = 'absolvent' and status = 'schvaleny');
$$;

create function public.aio_leads_project(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or (public.aio_approved() and exists (
    select 1 from public.aio_projects where id = p_project and ambassador = auth.uid()));
$$;

create function public.aio_owns_client(p_client uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.aio_clients c join public.aio_profiles p on p.user_id = c.user_id
    where c.id = p_client and c.user_id = auth.uid() and p.status = 'schvaleny');
$$;

create function public.aio_sees_client(p_client uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin()
    or public.aio_owns_client(p_client)
    or (public.aio_approved() and exists (
      select 1 from public.aio_projects where client_id = p_client and ambassador = auth.uid()));
$$;

-- Práva: číst smí jen oprávnění, zapisovat přímo jen správce, ostatní přes funkce níže
alter table public.aio_profiles enable row level security;
alter table public.aio_clients enable row level security;
alter table public.aio_audits enable row level security;
alter table public.aio_documents enable row level security;
alter table public.aio_projects enable row level security;
alter table public.aio_tasks enable row level security;
alter table public.aio_time enable row level security;
alter table public.aio_messages enable row level security;
alter table public.aio_interests enable row level security;

do $$ declare t text; begin
  foreach t in array array['profiles','clients','audits','documents','projects','tasks','time','messages','interests'] loop
    execute format('revoke all on public.aio_%s from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.aio_%s to authenticated', t);
    execute format('grant all on public.aio_%s to service_role', t);
    execute format('create policy aio_spravce on public.aio_%s for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

create policy aio_vlastni on public.aio_profiles for select to authenticated using (user_id = (select auth.uid()));
create policy aio_cte on public.aio_clients for select to authenticated
  using (public.aio_sees_client(id) or (brought_by = (select auth.uid()) and (select public.aio_approved())));
create policy aio_cte on public.aio_audits for select to authenticated using (public.aio_sees_client(client_id));
create policy aio_cte on public.aio_documents for select to authenticated using (public.aio_sees_client(client_id));
create policy aio_cte on public.aio_projects for select to authenticated
  using ((select public.aio_approved()) or public.aio_owns_client(client_id));
create policy aio_cte on public.aio_tasks for select to authenticated
  using ((select public.aio_approved()) or exists (
    select 1 from public.aio_projects p where p.id = project_id and public.aio_owns_client(p.client_id)));
create policy aio_cte on public.aio_time for select to authenticated
  using (user_id = (select auth.uid()) or exists (
    select 1 from public.aio_tasks t where t.id = task_id and public.aio_leads_project(t.project_id)));
create policy aio_cte on public.aio_messages for select to authenticated using (public.aio_sees_client(client_id));
create policy aio_cte on public.aio_interests for select to authenticated using (public.aio_sees_client(client_id));

-- Registrace do AIO marketingu (účet už existuje, tady vzniká profil)
create function public.aio_register(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_email text; v_confirmed boolean; v_role text := p->>'role'; v_client uuid;
begin
  if v_uid is null then raise exception 'Nejste přihlášeni.'; end if;
  if coalesce((p->>'consent')::boolean, false) is not true or coalesce(p->>'terms_version','') = '' then raise exception 'Chybí souhlas s podmínkami.'; end if;
  select email, email_confirmed_at is not null into v_email, v_confirmed from auth.users where id = v_uid;
  insert into public.aio_profiles (user_id, role, status, full_name, email, phone, course, course_year, skill, hours_week, wants_calls, portfolio_url, terms_version)
  values (v_uid, v_role, case when v_role = 'klient' then 'schvaleny' else 'ceka' end,
    trim(p->>'full_name'), v_email, nullif(trim(p->>'phone'),''), nullif(trim(p->>'course'),''),
    nullif(p->>'course_year','')::int, nullif(trim(p->>'skill'),''), nullif(p->>'hours_week','')::int,
    coalesce((p->>'wants_calls')::boolean, false), nullif(trim(p->>'portfolio_url'),''), left(p->>'terms_version', 40));
  if v_role = 'klient' then
    -- Firmu, kterou už zapsal konzultant, připojíme podle ověřeného e-mailu
    if v_confirmed then
      update public.aio_clients set user_id = v_uid,
        web = coalesce(nullif(trim(p->>'web'),''), web), goal = nullif(p->>'goal',''), phone = coalesce(nullif(trim(p->>'phone'),''), phone)
      where id = (select id from public.aio_clients where user_id is null and lower(email) = lower(v_email) order by created_at limit 1)
      returning id into v_client;
    end if;
    if v_client is null then
      insert into public.aio_clients (user_id, company, web, contact_name, email, phone, goal)
      values (v_uid, trim(p->>'company'), nullif(trim(p->>'web'),''), trim(p->>'full_name'), v_email, nullif(trim(p->>'phone'),''), nullif(p->>'goal',''));
    end if;
    if nullif(p->>'audit','') is not null then perform public.aio_attach_audit((p->>'audit')::uuid, null); end if;
  end if;
end $$;

-- Hotovou kontrolu webu přiloží k firmě (klient ke své, správce a ambasador k firmě, o kterou se starají)
create function public.aio_attach_audit(p_run uuid, p_client uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid := p_client;
begin
  if c is null then select id into c from public.aio_clients where user_id = auth.uid(); end if;
  if c is null or not public.aio_sees_client(c) then raise exception 'K této firmě nemáte přístup.'; end if;
  insert into public.aio_audits (client_id, url, score, items)
  select c, url, score, items from public.aio_audit_runs where id = p_run;
end $$;

create function public.aio_update_profile(p jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.aio_profiles set
    full_name = trim(p->>'full_name'), phone = nullif(trim(p->>'phone'),''), course = nullif(trim(p->>'course'),''),
    course_year = nullif(p->>'course_year','')::int, skill = nullif(trim(p->>'skill'),''),
    hours_week = nullif(p->>'hours_week','')::int, wants_calls = coalesce((p->>'wants_calls')::boolean, false),
    portfolio_url = nullif(trim(p->>'portfolio_url'),'')
  where user_id = auth.uid();
$$;

-- Jména kolegů bez kontaktů
create function public.aio_team() returns table (user_id uuid, full_name text)
language sql stable security definer set search_path = '' as $$
  select pr.user_id, pr.full_name from public.aio_profiles pr
  where pr.role = 'absolvent' and pr.status = 'schvaleny'
    and (public.aio_approved() or exists (
      select 1 from public.aio_projects p where p.ambassador = pr.user_id and public.aio_owns_client(p.client_id)));
$$;

create function public.aio_add_lead(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.aio_approved() then raise exception 'Nejdřív musí být schválený váš profil.'; end if;
  if nullif(trim(p->>'email'),'') is not null and exists (
    select 1 from public.aio_clients where lower(email) = lower(trim(p->>'email'))) then
    raise exception 'Tuhle firmu už někdo zapsal.';
  end if;
  insert into public.aio_clients (company, web, contact_name, email, phone, note, brought_by)
  values (trim(p->>'company'), nullif(trim(p->>'web'),''), nullif(trim(p->>'contact_name'),''),
    nullif(trim(p->>'email'),''), nullif(trim(p->>'phone'),''), nullif(trim(p->>'note'),''), auth.uid());
end $$;

-- Nástěnka
create function public.aio_claim(p_task uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.aio_approved() then raise exception 'Nejdřív musí být schválený váš profil.'; end if;
  perform pg_advisory_xact_lock(hashtext('aio_claim'), hashtext(auth.uid()::text));
  if (select count(*) from public.aio_tasks where assignee = auth.uid() and status = 'dela') >= 2 then
    raise exception 'Máte rozdělané dva úkoly. Nejdřív jeden dokončete.';
  end if;
  update public.aio_tasks set status = 'dela', assignee = auth.uid() where id = p_task and status = 'volne';
  if not found then raise exception 'Úkol už si vzal někdo jiný.'; end if;
end $$;

create function public.aio_release(p_task uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.aio_time where task_id = p_task) then
    raise exception 'Na úkolu už jsou zapsané hodiny. Domluvte se s ambasadorem.';
  end if;
  update public.aio_tasks set status = 'volne', assignee = null
  where id = p_task and assignee = auth.uid() and status = 'dela';
  if not found then raise exception 'Tento úkol nemůžete vrátit.'; end if;
end $$;

create function public.aio_log(p_task uuid, p_hours numeric, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.aio_approved() or not exists (
    select 1 from public.aio_tasks where id = p_task and assignee = auth.uid() and status = 'dela') then
    raise exception 'Hodiny zapisujete jen u svého rozdělaného úkolu.';
  end if;
  insert into public.aio_time (task_id, user_id, hours, note) values (p_task, auth.uid(), p_hours, nullif(trim(p_note),''));
end $$;

create function public.aio_submit(p_task uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.aio_time where task_id = p_task) then
    raise exception 'Nejdřív zapište odpracované hodiny.';
  end if;
  update public.aio_tasks set status = 'kontrola', review_note = null
  where id = p_task and assignee = auth.uid() and status = 'dela' and public.aio_approved();
  if not found then raise exception 'Tento úkol nemůžete odeslat.'; end if;
end $$;

create function public.aio_review(p_task uuid, p_ok boolean, p_hours numeric, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.aio_tasks;
begin
  select * into v from public.aio_tasks where id = p_task for update;
  if v.id is null or not public.aio_leads_project(v.project_id) then raise exception 'Úkol schvaluje ambasador zakázky.'; end if;
  if v.assignee = auth.uid() and not public.is_admin() then raise exception 'Vlastní úkol musí schválit správce.'; end if;
  if v.status <> 'kontrola' then raise exception 'Úkol nečeká na kontrolu.'; end if;
  if p_ok and (p_hours is null or p_hours < 0) then raise exception 'Chybí uznané hodiny.'; end if;
  update public.aio_tasks set
    status = case when p_ok then 'hotovo' else 'dela' end,
    approved_h = case when p_ok then p_hours end,
    review_note = nullif(trim(p_note),'')
  where id = p_task;
end $$;

-- Podíly: částka pro lidi se dělí podle uznaných hodin
create function public.aio_shares(p_project uuid) returns table (user_id uuid, full_name text, hours numeric, amount numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.aio_leads_project(p_project) or (public.aio_approved() and exists (
    select 1 from public.aio_tasks t where t.project_id = p_project and t.assignee = auth.uid()))) then
    return;
  end if;
  return query
  with h as (
    select t.assignee u, sum(t.approved_h) h from public.aio_tasks t
    where t.project_id = p_project and t.status = 'hotovo' and t.approved_h > 0 group by t.assignee)
  select h.u, coalesce(pr.full_name, 'Smazaný účet'), h.h,
    round(p.price * p.people_pct / 100 * h.h / sum(h.h) over (), 2)
  from h join public.aio_projects p on p.id = p_project left join public.aio_profiles pr on pr.user_id = h.u;
end $$;

-- Klient
create function public.aio_send(p_client uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.aio_sees_client(p_client) then raise exception 'K této firmě nemáte přístup.'; end if;
  insert into public.aio_messages (client_id, author, author_name, body)
  values (p_client, auth.uid(), coalesce((select full_name from public.aio_profiles where user_id = auth.uid()), 'AIO marketing'), trim(p_body));
end $$;

-- Klient si posuvníky vybere služby a odešle výběr najednou
create function public.aio_set_wants(p_services text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  select id into c from public.aio_clients where user_id = auth.uid() and public.aio_owns_client(id);
  if c is null then raise exception 'Služby vybírá přihlášený klient.'; end if;
  if cardinality(p_services) > 20 then raise exception 'Vybrali jste příliš mnoho služeb.'; end if;
  delete from public.aio_interests where client_id = c and service <> all (p_services);
  insert into public.aio_interests (client_id, service) select distinct c, x from unnest(p_services) x on conflict do nothing;
end $$;

-- Nová zakázka i s úkoly podle služby
create function public.aio_new_project(p_client uuid, p_service text, p_price numeric, p_ambassador uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; t jsonb;
begin
  if not public.is_admin() then raise exception 'Zakázku zakládá správce.'; end if;
  t := case p_service
    when 'GEO Visible balíček' then '[["Podrobný audit","Jak web a firmu vidí AI dnes. Projděte základní audit a doplňte, co chybí.",3],["Technické opravy","Aby se AI na web dostala a přečetla ho: robots.txt, sitemap, llms.txt, rychlost.",3],["Strukturovaná data","Údaje o firmě, službách, otevírací době a kontaktech ve formátu schema.org.",3],["Texty pro AI","Hlavní stránky a časté otázky tak, jak se zákazníci ptají. Nejvýš pět stránek.",6],["Kontrolní audit","Spusťte kontrolu znovu a porovnejte výsledek před a po.",1],["Vedení zakázky","Kontrola výstupů a kontakt s klientem.",4]]'
    when 'Google Analytics' then '[["Založení měření","Účet a měřicí kód na webu, souhlas s cookies.",2],["Měření kliknutí","Telefon, e-mail, mapa a formulář.",2],["Vedení zakázky","Kontrola, že data chodí, a předání klientovi.",1]]'
    when 'Měsíční péče a report' then '[["Měsíční report","Čísla za minulý měsíc a doporučení v běžné řeči.",0.5],["Drobné úpravy webu","Nejvýš 30 minut podle reportu nebo přání klienta.",0.5]]'
    when 'SEO webu' then '[["Co lidé hledají","Seznam slov a otázek, které zákazníci opravdu píšou.",3],["Titulky a popisky stránek","Každá stránka má vlastní titulek a popis.",3],["Úprava textů","Hlavní stránky podle nalezených slov.",5],["Technická kontrola","Rychlost, mobil, chybné odkazy, sitemap.",2],["Vedení zakázky","Kontrola výstupů a kontakt s klientem.",2]]'
    when 'Profil firmy na sítích' then '[["Založení nebo oprava profilu","Údaje o firmě, kontakty, otevírací doba.",1],["Obrázky a první příspěvek","Profilový a úvodní obrázek, jeden příspěvek.",1.5],["Vedení zakázky","Kontrola a předání přístupů klientovi.",0.5]]'
    when 'Texty a grafika' then '[["Zadání","Co má vzniknout, pro koho a kde to bude.",0.5],["Návrh","Text nebo grafika k připomínkám.",2],["Úpravy a předání","Zapracování připomínek a hotové soubory.",0.5]]'
    when 'Jednoduchý web' then '[["Struktura a podklady","Co na webu bude a co musí dodat klient.",4],["Texty","Hlavní stránka, služby, kontakt.",6],["Vzhled a stavba webu","Nejdřív mobil, potom počítač.",12],["Údaje pro Google a AI","Titulky, strukturovaná data, llms.txt, měření.",3],["Test a spuštění","Kontrola na telefonu, formuláře, doména.",2],["Vedení zakázky","Kontrola výstupů a kontakt s klientem.",3]]'
  end::jsonb;
  if t is null then raise exception 'Tuto službu neznáme.'; end if;
  insert into public.aio_projects (client_id, name, price, ambassador)
  select id, p_service || ': ' || company, p_price, p_ambassador from public.aio_clients where id = p_client returning id into v;
  if v is null then raise exception 'Firma neexistuje.'; end if;
  insert into public.aio_tasks (project_id, title, description, estimate_h, sort, assignee, status)
  select v, x->>0, x->>1, (x->>2)::numeric, n,
    case when x->>0 = 'Vedení zakázky' then p_ambassador end,
    case when x->>0 = 'Vedení zakázky' and p_ambassador is not null then 'dela' else 'volne' end
  from jsonb_array_elements(t) with ordinality as e(x, n);
  delete from public.aio_interests where client_id = p_client and service = p_service;
  return v;
end $$;

-- Kdo se registruje přes aiomarketing.cz, nemá dostávat studijní připomínky z micek.academy
create function public.aio_skip_academy_reminders() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'app' = 'aio' then
    insert into public.email_prefs (user_id, reminders) values (new.id, false) on conflict (user_id) do nothing;
  end if;
  return new;
exception when others then return new;
end $$;
create trigger on_auth_user_created_aio after insert on auth.users
  for each row execute function public.aio_skip_academy_reminders();

-- Soubory klientů (audity a reporty v PDF): <id klienta>/<soubor>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aio-soubory', 'aio-soubory', false, 20971520, array['application/pdf']) on conflict (id) do nothing;
create policy aio_soubory_spravce on storage.objects for all to authenticated
  using (bucket_id = 'aio-soubory' and (select public.is_admin()))
  with check (bucket_id = 'aio-soubory' and (select public.is_admin()));
create policy aio_soubory_cte on storage.objects for select to authenticated
  using (case when bucket_id = 'aio-soubory' then exists (
    select 1 from public.aio_documents d where d.path = name and public.aio_sees_client(d.client_id)) else false end);

do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'public'::regnamespace and proname like 'aio\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;
revoke all on function public.aio_skip_academy_reminders() from authenticated;

commit;
