-- Independent pilot schema. Never grants access to legacy demo tables.
begin;
create table public.arre_rooms(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 name text not null check(length(trim(name)) between 1 and 100)
);
create table public.arre_reviewers(
 room_id uuid references public.arre_rooms on delete cascade,
 reviewer_id uuid references auth.users on delete cascade,
 primary key(room_id,reviewer_id)
);
create table public.arre_versions(
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.arre_rooms on delete cascade,
 created_at timestamptz not null default now(),
 brief text not null check(length(trim(brief)) between 1 and 5000)
);
create table public.arre_comments(
 id uuid primary key default gen_random_uuid(),
 version_id uuid not null references public.arre_versions on delete cascade,
 author_id uuid not null default auth.uid() references auth.users,
 created_at timestamptz not null default now(),
 body text not null check(length(trim(body)) between 1 and 1200)
);
alter table public.arre_rooms enable row level security;
alter table public.arre_reviewers enable row level security;
alter table public.arre_versions enable row level security;
alter table public.arre_comments enable row level security;
revoke all on public.arre_rooms,public.arre_reviewers,public.arre_versions,public.arre_comments from public, anon, authenticated;
grant select on public.arre_rooms,public.arre_reviewers,public.arre_versions,public.arre_comments to authenticated;
grant insert(name) on public.arre_rooms to authenticated;
grant insert(room_id,reviewer_id),delete on public.arre_reviewers to authenticated;
grant insert(room_id,brief) on public.arre_versions to authenticated;
grant insert(version_id,body) on public.arre_comments to authenticated;
-- Avoid circular policies between membership and rooms.
create function public.arre_is_owner(room uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.arre_rooms r where r.id=room and r.owner_id=auth.uid())
$$;
revoke all on function public.arre_is_owner(uuid) from public,anon;
grant execute on function public.arre_is_owner(uuid) to authenticated;
create policy room_read on public.arre_rooms for select to authenticated using(
 owner_id=auth.uid() or exists(select 1 from public.arre_reviewers m where m.room_id=arre_rooms.id and m.reviewer_id=auth.uid())
);
create policy room_create on public.arre_rooms for insert to authenticated with check(owner_id=auth.uid());
create policy member_read on public.arre_reviewers for select to authenticated using(reviewer_id=auth.uid() or public.arre_is_owner(room_id));
create policy member_add on public.arre_reviewers for insert to authenticated with check(public.arre_is_owner(room_id));
create policy member_remove on public.arre_reviewers for delete to authenticated using(public.arre_is_owner(room_id));
create policy version_read on public.arre_versions for select to authenticated using(exists(select 1 from public.arre_rooms r where r.id=arre_versions.room_id));
create policy version_create on public.arre_versions for insert to authenticated with check(public.arre_is_owner(room_id));
create policy comment_read on public.arre_comments for select to authenticated using(exists(select 1 from public.arre_versions v where v.id=arre_comments.version_id));
create policy comment_create on public.arre_comments for insert to authenticated with check(author_id=auth.uid() and exists(select 1 from public.arre_versions v where v.id=arre_comments.version_id));
create index arre_versions_by_room on public.arre_versions(room_id,created_at);
create index arre_comments_by_version on public.arre_comments(version_id,created_at);
commit;
