begin;
create table public.event_link_rooms (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 100),
 edit_hash text not null unique,
 manage_hash text not null unique check(manage_hash<>edit_hash),
 data jsonb not null default '[]'::jsonb check(jsonb_typeof(data)='array'),
 revision integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.event_link_rooms enable row level security;
revoke all on public.event_link_rooms from public,anon,authenticated;
create function public.create_guest_event_room(room_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare e text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); m text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); r public.event_link_rooms;
begin
 insert into public.event_link_rooms(name,edit_hash,manage_hash) values(trim(room_name),encode(sha256(convert_to(e,'UTF8')),'hex'),encode(sha256(convert_to(m,'UTF8')),'hex')) returning * into r;
 return jsonb_build_object('id',r.id,'name',r.name,'data',r.data,'revision',r.revision,'edit_token',e,'manage_token',m,'can_manage',true,'edit_valid',true);
end;$$;
create function public.read_guest_event_room(access_token text,candidate_edit_token text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare h text; r public.event_link_rooms;
begin
 if access_token is null or access_token !~ '^[a-f0-9]{64}$' then raise exception 'LINK_INVALID: 편집 링크가 올바르지 않습니다'; end if;
 h:=encode(sha256(convert_to(access_token,'UTF8')),'hex');
 select * into r from public.event_link_rooms where edit_hash=h or manage_hash=h;
 if r.id is null then raise exception 'LINK_INVALID: 만료되었거나 올바르지 않은 링크입니다'; end if;
 return jsonb_build_object('id',r.id,'name',r.name,'data',r.data,'revision',r.revision,'can_manage',r.manage_hash=h,'edit_valid',r.edit_hash=encode(sha256(convert_to(coalesce(candidate_edit_token,''),'UTF8')),'hex'));
end;$$;
create function public.save_guest_event_room(access_token text,expected_revision integer,events jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare h text; next_revision integer;
begin
 if access_token is null or access_token !~ '^[a-f0-9]{64}$' then raise exception 'LINK_INVALID: 편집 링크를 확인해 주세요'; end if;
 h:=encode(sha256(convert_to(access_token,'UTF8')),'hex');
 if not exists(select 1 from public.event_link_rooms where edit_hash=h or manage_hash=h) then raise exception 'LINK_INVALID: 이 링크는 만료되었거나 접근 권한이 없습니다'; end if;
 if events is null or jsonb_typeof(events)<>'array' or octet_length(events::text)>2000000 then raise exception '저장할 데이터의 형식 또는 용량을 확인해 주세요'; end if;
 update public.event_link_rooms set data=events,revision=revision+1,updated_at=now() where (edit_hash=h or manage_hash=h) and revision=expected_revision returning revision into next_revision;
 if next_revision is null then raise exception 'CONFLICT: 다른 담당자가 먼저 수정했습니다. 현재 작업을 백업한 뒤 최신 내용을 불러오세요'; end if;
 return next_revision;
end;$$;
create function public.rotate_guest_event_link(manage_token text) returns text language plpgsql security definer set search_path='' as $$
declare h text; e text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); changed uuid;
begin
 if manage_token is null or manage_token !~ '^[a-f0-9]{64}$' then raise exception '관리 링크가 필요합니다'; end if;
 h:=encode(sha256(convert_to(manage_token,'UTF8')),'hex');
 update public.event_link_rooms set edit_hash=encode(sha256(convert_to(e,'UTF8')),'hex'),updated_at=now() where manage_hash=h returning id into changed;
 if changed is null then raise exception '관리 링크에서만 재발급할 수 있습니다'; end if;
 return e;
end;$$;
revoke all on function public.create_guest_event_room(text),public.read_guest_event_room(text,text),public.save_guest_event_room(text,integer,jsonb),public.rotate_guest_event_link(text) from public;
grant execute on function public.create_guest_event_room(text),public.read_guest_event_room(text,text),public.save_guest_event_room(text,integer,jsonb),public.rotate_guest_event_link(text) to anon,authenticated;
commit;


