-- Pozvánka zástupce do firmy, kterou zapsal správce nebo specialista. Odkaz je jednorázový a platí 30 dní.
begin;
create table public.aio_invites (
  client_id uuid primary key references public.aio_clients(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '30 days'
);
alter table public.aio_invites enable row level security;
revoke all on public.aio_invites from anon, authenticated;

create function public.aio_invite(p_client uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not exists (select 1 from public.aio_clients c where c.id = p_client
    and (public.is_admin() or (c.brought_by = auth.uid() and public.aio_approved()))) then raise exception 'K této firmě nemáte přístup.'; end if;
  if exists (select 1 from public.aio_clients where id = p_client and user_id is not null) then raise exception 'Firma už účet má.'; end if;
  insert into public.aio_invites as i (client_id, created_by) values (p_client, auth.uid())
  on conflict (client_id) do update set
    token = case when i.expires_at < now() then gen_random_uuid() else i.token end, expires_at = now() + interval '30 days'
  returning token into v;
  return v;
end $$;

create function public.aio_invite_info(p_token uuid) returns table (company text, contact_name text, email text)
language sql stable security definer set search_path = '' as $$
  select c.company, c.contact_name, c.email from public.aio_invites i join public.aio_clients c on c.id = i.client_id
  where i.token = p_token and i.expires_at > now() and c.user_id is null;
$$;

create function public.aio_accept_invite(p_token uuid, p_name text, p_terms text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_email text; v_ok boolean; c public.aio_clients;
begin
  if v_uid is null then raise exception 'Nejste přihlášeni.'; end if;
  if coalesce(p_terms,'') = '' then raise exception 'Chybí souhlas s podmínkami.'; end if;
  select email, email_confirmed_at is not null into v_email, v_ok from auth.users where id = v_uid;
  if not coalesce(v_ok, false) then raise exception 'Nejdřív potvrďte svůj e-mail.'; end if;
  if public.is_admin() or exists (select 1 from public.aio_profiles where user_id = v_uid) then raise exception 'Tento účet už v aplikaci je. Pozvánku použijte s jiným e-mailem.'; end if;
  delete from public.aio_invites where token = p_token and expires_at > now() returning client_id into c.id;
  if c.id is null then raise exception 'Pozvánka už neplatí. Řekněte si o novou na 606 663 826.'; end if;
  select * into c from public.aio_clients where id = c.id and user_id is null for update;
  if not found then raise exception 'Firma už účet má.'; end if;
  insert into public.aio_profiles (user_id, role, status, full_name, email, phone, terms_version)
  values (v_uid, 'klient', 'schvaleny', coalesce(nullif(trim(p_name),''), c.contact_name, c.company), v_email, c.phone, left(p_terms, 40));
  update public.aio_clients set user_id = v_uid, email = v_email, contact_name = coalesce(nullif(trim(p_name),''), contact_name) where id = c.id;
end $$;
revoke all on function public.aio_invite(uuid), public.aio_invite_info(uuid), public.aio_accept_invite(uuid, text, text) from public, anon, authenticated;
grant execute on function public.aio_invite(uuid), public.aio_accept_invite(uuid, text, text) to authenticated;
grant execute on function public.aio_invite_info(uuid) to anon, authenticated;
commit;
