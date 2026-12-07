begin;
create table public.event_rooms (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 100),
 owner_id uuid not null references auth.users(id), invite_code text not null unique default replace(gen_random_uuid()::text,'-',''),
 data jsonb not null default '[]'::jsonb check(jsonb_typeof(data)='array'), revision integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.event_members (room_id uuid not null references public.event_rooms(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,primary key(room_id,user_id));
alter table public.event_rooms enable row level security;
alter table public.event_members enable row level security;
create policy own_membership on public.event_members for select to authenticated using(user_id=auth.uid());
create policy member_read on public.event_rooms for select to authenticated using(exists(select 1 from public.event_members where room_id=event_rooms.id and user_id=auth.uid()));
revoke all on public.event_rooms,public.event_members from anon,authenticated;
grant select on public.event_rooms,public.event_members to authenticated;
create function public.create_event_room(room_name text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare rid uuid;
begin
 if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
 insert into public.event_rooms(name,owner_id) values(trim(room_name),auth.uid()) returning id into rid;
 insert into public.event_members values(rid,auth.uid()); return rid;
end;$$;
create function public.join_event_room(code text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare rid uuid;
begin
 if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
 select id into rid from public.event_rooms where invite_code=lower(trim(code));
 if rid is null then raise exception '초대 코드가 올바르지 않습니다'; end if;
 insert into public.event_members values(rid,auth.uid()) on conflict do nothing; return rid;
end;$$;
create function public.save_event_room(room_id uuid,expected_revision integer,events jsonb) returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare next_revision integer;
begin
 if auth.uid() is null or not exists(select 1 from public.event_members m where m.room_id=save_event_room.room_id and m.user_id=auth.uid()) then raise exception '접근 권한이 없습니다'; end if;
 if jsonb_typeof(events) <> 'array' or octet_length(events::text)>2000000 then raise exception '데이터 형식 또는 용량을 확인해 주세요'; end if;
 update public.event_rooms r set data=events,revision=r.revision+1,updated_at=now() where r.id=save_event_room.room_id and r.revision=expected_revision returning r.revision into next_revision;
 if next_revision is null then raise exception 'CONFLICT: 다른 담당자가 먼저 수정했습니다'; end if; return next_revision;
end;$$;
revoke execute on function public.create_event_room(text),public.join_event_room(text),public.save_event_room(uuid,integer,jsonb) from public,anon;
grant execute on function public.create_event_room(text),public.join_event_room(text),public.save_event_room(uuid,integer,jsonb) to authenticated;
commit;


