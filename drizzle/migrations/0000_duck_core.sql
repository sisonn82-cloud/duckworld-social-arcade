create type public.app_role as enum ('admin', 'moderator', 'user');
create type public.item_category as enum ('hair', 'hat', 'face', 'shirt', 'pants');

-- ============ tables ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  onboarded boolean not null default false,
  avatar jsonb not null default '{"body":{"head":"#f5cd2f","torso":"#c4281b","arms":"#c4281b","legs":"#0d69ab"},"slots":{"hair":"hair-classic","hat":null,"face":"face-smile","shirt":null,"pants":null},"tints":{}}'::jsonb,
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower_idx on public.profiles (lower(username));
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Signed-in users can view profiles" on public.profiles for select to authenticated using (true);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin', 'moderator'))
$$;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated, service_role;

create policy "Users see own roles, staff see all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));

create table public.account_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date
);
grant select on public.account_private to authenticated;
grant all on public.account_private to service_role;
alter table public.account_private enable row level security;
create policy "Owner reads own private data" on public.account_private for select to authenticated
  using (user_id = (select auth.uid()));

create table public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
grant select on public.wallets to authenticated;
grant all on public.wallets to service_role;
alter table public.wallets enable row level security;
create policy "Owner reads own wallet" on public.wallets for select to authenticated
  using (user_id = (select auth.uid()));

create table public.items (
  id text primary key,
  category public.item_category not null,
  name text not null,
  price integer not null default 0 check (price >= 0),
  style text not null,
  color text not null,
  sort integer not null default 0
);
grant select on public.items to anon, authenticated;
grant all on public.items to service_role;
alter table public.items enable row level security;
create policy "Anyone can view items" on public.items for select to anon, authenticated using (true);

create table public.inventory (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null references public.items(id) on delete cascade,
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index inventory_item_id_idx on public.inventory (item_id);
grant select on public.inventory to authenticated;
grant all on public.inventory to service_role;
alter table public.inventory enable row level security;
create policy "Owner reads own inventory" on public.inventory for select to authenticated
  using (user_id = (select auth.uid()));

create table public.blocked_words (
  word text primary key
);
grant select, insert, delete on public.blocked_words to authenticated;
grant all on public.blocked_words to service_role;
alter table public.blocked_words enable row level security;
create policy "Staff read blocked words" on public.blocked_words for select to authenticated using ((select public.is_staff()));
create policy "Staff add blocked words" on public.blocked_words for insert to authenticated with check ((select public.is_staff()));
create policy "Staff remove blocked words" on public.blocked_words for delete to authenticated using ((select public.is_staff()));

create table public.sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('mute', 'ban')),
  reason text not null default '',
  expires_at timestamptz,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index sanctions_user_id_idx on public.sanctions (user_id);
grant select, insert, delete on public.sanctions to authenticated;
grant all on public.sanctions to service_role;
alter table public.sanctions enable row level security;
create policy "Owner and staff read sanctions" on public.sanctions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "Staff create sanctions" on public.sanctions for insert to authenticated
  with check ((select public.is_staff()) and created_by = (select auth.uid()));
create policy "Staff remove sanctions" on public.sanctions for delete to authenticated using ((select public.is_staff()));

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null default '',
  room text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index chat_messages_room_created_idx on public.chat_messages (room, created_at desc);
create index chat_messages_user_id_idx on public.chat_messages (user_id, created_at desc);
grant select, insert on public.chat_messages to authenticated;
grant all on public.chat_messages to service_role;
alter table public.chat_messages enable row level security;
create policy "Owner and staff read chat" on public.chat_messages for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));
create policy "Users send own chat" on public.chat_messages for insert to authenticated
  with check (user_id = (select auth.uid()));

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  reported_text text not null default '',
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
create index reports_status_created_idx on public.reports (status, created_at desc);
create index reports_reporter_id_idx on public.reports (reporter_id);
create index reports_reported_user_id_idx on public.reports (reported_user_id);
grant select, insert, update on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Reporter and staff read reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_staff()));
create policy "Users file reports" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
create policy "Staff update reports" on public.reports for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- ============ helpers ============
create or replace function public.age_years(_birth date)
returns integer language sql stable set search_path = public as $$
  select extract(year from age(current_date, _birth))::integer
$$;

create or replace function public.username_available(_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(_username))
$$;
grant execute on function public.username_available(text) to anon, authenticated;

create or replace function public.censor_text(_text text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  _out text := _text;
  _w text;
begin
  _out := regexp_replace(_out, '(https?://|www\.)\S+', '###', 'gi');
  _out := regexp_replace(_out, '\S+@\S+\.\S+', '###', 'g');
  _out := regexp_replace(_out, '(\d[\s.\-]?){6,}', '###', 'g');
  for _w in select word from public.blocked_words loop
    _out := regexp_replace(_out, '\m' || regexp_replace(_w, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '\M', '***', 'gi');
  end loop;
  return _out;
end $$;
revoke execute on function public.censor_text(text) from public, anon;
grant execute on function public.censor_text(text) to authenticated, service_role;

-- ============ signup ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _username text := nullif(trim(new.raw_user_meta_data->>'username'), '');
  _birth date;
  _ok boolean := false;
begin
  begin
    _birth := (new.raw_user_meta_data->>'birth_date')::date;
  exception when others then
    _birth := null;
  end;
  if _birth is not null and (_birth > current_date or public.age_years(_birth) > 120) then
    _birth := null;
  end if;
  if _birth is not null and public.age_years(_birth) < 5 then
    raise exception 'Idade minima para criar conta: 5 anos';
  end if;
  if _username is not null and _username ~ '^[A-Za-z0-9_]{3,20}$' and _birth is not null
     and not exists (select 1 from public.profiles where lower(username) = lower(_username)) then
    _ok := true;
  else
    _username := 'pato_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;
  insert into public.profiles (id, username, onboarded) values (new.id, _username, _ok);
  insert into public.account_private (user_id, birth_date) values (new.id, case when _ok then _birth else null end);
  insert into public.wallets (user_id) values (new.id);
  insert into public.inventory (user_id, item_id)
    select new.id, id from public.items where id in ('hair-classic', 'face-smile');
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.complete_onboarding(_username text, _birth_date date)
returns void language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  if _username is null or _username !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'invalid_username'; end if;
  if _birth_date is null or _birth_date > current_date or public.age_years(_birth_date) > 120 then raise exception 'invalid_birth_date'; end if;
  if public.age_years(_birth_date) < 5 then raise exception 'too_young'; end if;
  if exists (select 1 from public.profiles where lower(username) = lower(_username) and id <> _uid) then
    raise exception 'username_taken';
  end if;
  if exists (select 1 from public.profiles where id = _uid and onboarded) then raise exception 'already_onboarded'; end if;
  update public.profiles set username = _username, onboarded = true where id = _uid;
  update public.account_private set birth_date = _birth_date where user_id = _uid;
end $$;
revoke execute on function public.complete_onboarding(text, date) from public, anon;
grant execute on function public.complete_onboarding(text, date) to authenticated;

-- ============ shop & avatar ============
create or replace function public.buy_item(_item_id text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _price integer;
  _balance integer;
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  select price into _price from public.items where id = _item_id;
  if _price is null then raise exception 'item_not_found'; end if;
  if exists (select 1 from public.inventory where user_id = _uid and item_id = _item_id) then
    raise exception 'already_owned';
  end if;
  select balance into _balance from public.wallets where user_id = _uid for update;
  if _balance is null or _balance < _price then raise exception 'insufficient_duckdol'; end if;
  update public.wallets set balance = balance - _price, updated_at = now() where user_id = _uid;
  insert into public.inventory (user_id, item_id) values (_uid, _item_id);
  return _balance - _price;
end $$;
revoke execute on function public.buy_item(text) from public, anon;
grant execute on function public.buy_item(text) to authenticated;

create or replace function public.save_avatar(_avatar jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _slot text;
  _part text;
  _item text;
  _col text;
  _slots jsonb := '{}'::jsonb;
  _tints jsonb := '{}'::jsonb;
  _body jsonb := '{}'::jsonb;
  _result jsonb;
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  foreach _slot in array array['hair', 'hat', 'face', 'shirt', 'pants'] loop
    _item := _avatar->'slots'->>_slot;
    if _item is not null and not exists (
      select 1 from public.inventory i join public.items it on it.id = i.item_id
      where i.user_id = _uid and i.item_id = _item and it.category::text = _slot
    ) then
      raise exception 'item_not_owned';
    end if;
    _slots := _slots || jsonb_build_object(_slot, _item);
    _col := _avatar->'tints'->>_slot;
    if _col is not null and _col ~ '^#[0-9a-fA-F]{6}$' then
      _tints := _tints || jsonb_build_object(_slot, lower(_col));
    end if;
  end loop;
  foreach _part in array array['head', 'torso', 'arms', 'legs'] loop
    _col := coalesce(_avatar->'body'->>_part, '');
    if _col !~ '^#[0-9a-fA-F]{6}$' then raise exception 'invalid_color'; end if;
    _body := _body || jsonb_build_object(_part, lower(_col));
  end loop;
  _result := jsonb_build_object('body', _body, 'slots', _slots, 'tints', _tints);
  update public.profiles set avatar = _result where id = _uid;
  return _result;
end $$;
revoke execute on function public.save_avatar(jsonb) from public, anon;
grant execute on function public.save_avatar(jsonb) to authenticated;

-- ============ chat moderation ============
create or replace function public.prepare_chat_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _name text;
  _onboarded boolean;
begin
  select username, onboarded into _name, _onboarded from public.profiles where id = new.user_id;
  if _name is null or not _onboarded then raise exception 'not_onboarded'; end if;
  if exists (select 1 from public.sanctions where user_id = new.user_id and (expires_at is null or expires_at > now())) then
    raise exception 'chat_blocked';
  end if;
  new.content := trim(new.content);
  if length(new.content) < 1 or length(new.content) > 200 then raise exception 'invalid_message'; end if;
  if length(new.room) > 60 then raise exception 'invalid_room'; end if;
  new.content := public.censor_text(new.content);
  new.username := _name;
  new.created_at := now();
  return new;
end $$;
revoke execute on function public.prepare_chat_message() from public, anon, authenticated;
create trigger chat_messages_prepare before insert on public.chat_messages
  for each row execute function public.prepare_chat_message();

create or replace function public.set_moderator(_user_id uuid, _enabled boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'not_allowed'; end if;
  if _enabled then
    insert into public.user_roles (user_id, role) values (_user_id, 'moderator') on conflict do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role = 'moderator';
  end if;
end $$;
revoke execute on function public.set_moderator(uuid, boolean) from public, anon;
grant execute on function public.set_moderator(uuid, boolean) to authenticated;

-- ============ seed ============
insert into public.items (id, category, name, price, style, color, sort) values
  ('hair-classic', 'hair', 'Cabelinho Clássico', 0, 'short', '#4a2c17', 1),
  ('hair-spiky', 'hair', 'Espetado', 40, 'spiky', '#f2c200', 2),
  ('hair-long', 'hair', 'Cabelo Longo', 60, 'long', '#2b1b12', 3),
  ('hair-mohawk', 'hair', 'Moicano', 80, 'mohawk', '#e0218a', 4),
  ('hair-afro', 'hair', 'Black Power', 80, 'afro', '#1d1d1d', 5),
  ('hat-cap', 'hat', 'Boné Duck', 0, 'cap', '#15c21a', 1),
  ('hat-beanie', 'hat', 'Gorro', 50, 'beanie', '#d6332a', 2),
  ('hat-party', 'hat', 'Chapéu de Festa', 50, 'party', '#8e44ff', 3),
  ('hat-top', 'hat', 'Cartola', 120, 'top', '#1b1b1f', 4),
  ('hat-crown', 'hat', 'Coroa', 300, 'crown', '#f6c21c', 5),
  ('face-smile', 'face', 'Sorriso', 0, 'smile', '#1b1b1f', 1),
  ('face-happy', 'face', 'Felizão', 20, 'happy', '#1b1b1f', 2),
  ('face-wink', 'face', 'Piscadinha', 30, 'wink', '#1b1b1f', 3),
  ('face-surprised', 'face', 'Surpreso', 30, 'surprised', '#1b1b1f', 4),
  ('face-angry', 'face', 'Bravo', 30, 'angry', '#1b1b1f', 5),
  ('face-cool', 'face', 'Óculos Escuros', 60, 'cool', '#1b1b1f', 6),
  ('shirt-plain', 'shirt', 'Camiseta Lisa', 0, 'plain', '#ffffff', 1),
  ('shirt-stripes', 'shirt', 'Camiseta Listrada', 40, 'stripes', '#2f7de1', 2),
  ('shirt-duck', 'shirt', 'Camiseta Duck', 50, 'duck', '#15c21a', 3),
  ('shirt-star', 'shirt', 'Camiseta Estrela', 60, 'star', '#1b1b1f', 4),
  ('shirt-heart', 'shirt', 'Camiseta Coração', 60, 'heart', '#ffffff', 5),
  ('shirt-suit', 'shirt', 'Terno', 150, 'suit', '#2a2f3a', 6),
  ('pants-jeans', 'pants', 'Calça Jeans', 0, 'plain', '#2f5fa8', 1),
  ('pants-black', 'pants', 'Calça Preta', 30, 'plain', '#1b1b1f', 2),
  ('pants-green', 'pants', 'Calça Verde', 30, 'plain', '#15a51a', 3),
  ('pants-stripe', 'pants', 'Calça Esportiva', 50, 'stripe', '#d6332a', 4),
  ('pants-gold', 'pants', 'Calça Dourada', 200, 'plain', '#f6c21c', 5);

insert into public.blocked_words (word) values
  ('merda'), ('bosta'), ('porra'), ('caralho'), ('puta'), ('puto'), ('fdp'), ('vsf'), ('foda'), ('foder'),
  ('cu'), ('buceta'), ('pinto'), ('viado'), ('idiota'), ('burro'), ('otario'), ('otário'), ('imbecil'), ('desgraçado'),
  ('fuck'), ('shit'), ('bitch'), ('asshole'), ('dick'), ('stupid');