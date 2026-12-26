create sequence public.profile_number_seq;

alter table public.profiles
  add column number bigint,
  add column nationality text,
  add column playing_game text,
  add column playing_at timestamptz;

update public.profiles p set number = s.n
from (select id, row_number() over (order by created_at, id) as n from public.profiles) s
where s.id = p.id;

select setval('public.profile_number_seq', greatest((select coalesce(max(number), 0) from public.profiles), 1),
              (select count(*) > 0 from public.profiles));

alter table public.profiles alter column number set default nextval('public.profile_number_seq');
create unique index profiles_number_idx on public.profiles (number);
alter table public.profiles add constraint profiles_nationality_code check (nationality is null or nationality ~ '^[A-Z]{2}$');

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_idx on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_requester_idx on public.friendships (requester_id);
create index friendships_addressee_idx on public.friendships (addressee_id);
grant select on public.friendships to authenticated;
grant all on public.friendships to service_role;
alter table public.friendships enable row level security;
create policy "Players read own friendships" on public.friendships for select to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  _username text := nullif(trim(new.raw_user_meta_data->>'username'), '');
  _nat text := upper(nullif(trim(new.raw_user_meta_data->>'nationality'), ''));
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
  if _nat is not null and _nat !~ '^[A-Z]{2}$' then
    _nat := null;
  end if;
  if _username is not null and _username ~ '^[A-Za-z0-9_]{3,20}$' and _birth is not null and _nat is not null
     and not exists (select 1 from public.profiles where lower(username) = lower(_username)) then
    _ok := true;
  else
    _username := 'pato_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;
  insert into public.profiles (id, username, onboarded, nationality) values (new.id, _username, _ok, _nat);
  insert into public.account_private (user_id, birth_date) values (new.id, case when _ok then _birth else null end);
  insert into public.wallets (user_id) values (new.id);
  insert into public.inventory (user_id, item_id)
    select new.id, id from public.items where id in ('hair-classic', 'face-smile');
  return new;
end $function$;

create function public.complete_signup(_username text, _birth_date date, _nationality text)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  if _username is null or _username !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'invalid_username'; end if;
  if _birth_date is null or _birth_date > current_date or public.age_years(_birth_date) > 120 then raise exception 'invalid_birth_date'; end if;
  if public.age_years(_birth_date) < 5 then raise exception 'too_young'; end if;
  if _nationality is null or _nationality !~ '^[A-Z]{2}$' then raise exception 'invalid_nationality'; end if;
  if exists (select 1 from public.profiles where lower(username) = lower(_username) and id <> _uid) then
    raise exception 'username_taken';
  end if;
  if exists (select 1 from public.profiles where id = _uid and onboarded) then raise exception 'already_onboarded'; end if;
  update public.profiles set username = _username, onboarded = true, nationality = _nationality where id = _uid;
  update public.account_private set birth_date = _birth_date where user_id = _uid;
end $function$;

create function public.set_nationality(_nationality text)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  if _nationality is null or _nationality !~ '^[A-Z]{2}$' then raise exception 'invalid_nationality'; end if;
  update public.profiles set nationality = _nationality where id = _uid and nationality is null;
end $function$;

create function public.player_count()
returns bigint language sql stable security definer set search_path to 'public' as $function$
  select count(*) from public.profiles
$function$;

create function public.set_playing(_game_id text)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  if _game_id is not null and _game_id !~ '^[a-z0-9-]{1,40}$' then raise exception 'invalid_game'; end if;
  update public.profiles set playing_game = _game_id, playing_at = now() where id = _uid;
end $function$;

create function public.friend_relation(_me uuid, _other uuid)
returns text language sql stable security definer set search_path to 'public' as $function$
  select case
    when _me = _other then 'self'
    else coalesce((
      select case
        when f.status = 'accepted' then 'friends'
        when f.requester_id = _me then 'sent'
        else 'received'
      end
      from public.friendships f
      where (f.requester_id = _me and f.addressee_id = _other) or (f.requester_id = _other and f.addressee_id = _me)
    ), 'none')
  end
$function$;

create function public.player_page(_number bigint)
returns table (user_id uuid, number bigint, username text, avatar jsonb, created_at timestamptz, relation text, playing_game text)
language sql stable security definer set search_path to 'public' as $function$
  select p.id, p.number, p.username, p.avatar, p.created_at, r.relation,
         case when r.relation in ('self', 'friends') and p.playing_at > now() - interval '90 seconds' then p.playing_game end
  from public.profiles p
  cross join lateral (select public.friend_relation(auth.uid(), p.id) as relation) r
  where p.number = _number and p.onboarded and auth.uid() is not null
$function$;

create function public.my_friends()
returns table (user_id uuid, number bigint, username text, avatar jsonb, relation text, playing_game text)
language sql stable security definer set search_path to 'public' as $function$
  select p.id, p.number, p.username, p.avatar,
         case when f.status = 'accepted' then 'friends' when f.requester_id = auth.uid() then 'sent' else 'received' end,
         case when f.status = 'accepted' and p.playing_at > now() - interval '90 seconds' then p.playing_game end
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  where f.requester_id = auth.uid() or f.addressee_id = auth.uid()
  order by lower(p.username)
$function$;

create function public.request_friend(_number bigint)
returns text language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
  _other uuid;
  _row public.friendships;
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  select id into _other from public.profiles where number = _number and onboarded;
  if _other is null then raise exception 'player_not_found'; end if;
  if _other = _uid then raise exception 'cannot_friend_self'; end if;
  select * into _row from public.friendships f
   where (f.requester_id = _uid and f.addressee_id = _other) or (f.requester_id = _other and f.addressee_id = _uid);
  if found then
    if _row.status = 'accepted' then raise exception 'already_friends'; end if;
    if _row.requester_id = _uid then raise exception 'request_pending'; end if;
    update public.friendships set status = 'accepted' where id = _row.id;
    return 'friends';
  end if;
  if (select count(*) from public.friendships f where f.requester_id = _uid or f.addressee_id = _uid) >= 200 then
    raise exception 'too_many_friends';
  end if;
  insert into public.friendships (requester_id, addressee_id) values (_uid, _other);
  return 'sent';
end $function$;

create function public.answer_friend(_user_id uuid, _accept boolean)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  if _accept then
    update public.friendships set status = 'accepted'
     where requester_id = _user_id and addressee_id = _uid and status = 'pending';
  else
    delete from public.friendships
     where requester_id = _user_id and addressee_id = _uid and status = 'pending';
  end if;
  if not found then raise exception 'request_not_found'; end if;
end $function$;

create function public.remove_friend(_user_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not_authenticated'; end if;
  delete from public.friendships f
   where (f.requester_id = _uid and f.addressee_id = _user_id) or (f.requester_id = _user_id and f.addressee_id = _uid);
end $function$;

revoke execute on function public.complete_signup(text, date, text), public.set_nationality(text), public.set_playing(text),
  public.friend_relation(uuid, uuid), public.player_page(bigint), public.my_friends(), public.request_friend(bigint),
  public.answer_friend(uuid, boolean), public.remove_friend(uuid) from public, anon;
grant execute on function public.complete_signup(text, date, text), public.set_nationality(text), public.set_playing(text),
  public.player_page(bigint), public.my_friends(), public.request_friend(bigint),
  public.answer_friend(uuid, boolean), public.remove_friend(uuid) to authenticated, service_role;
revoke execute on function public.friend_relation(uuid, uuid) from authenticated;
grant execute on function public.player_count() to anon, authenticated, service_role;

comment on function public.complete_onboarding(text, date) is 'DEPRECATED: replaced by complete_signup, which also requires nationality';