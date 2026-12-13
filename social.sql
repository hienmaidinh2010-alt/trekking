begin;
alter table public.entries drop constraint if exists entries_trail_check;
alter table public.entries add constraint entries_trail_check check (trail between 1 and 23);
create table public.trek_profiles (
 id uuid primary key default auth.uid() references auth.users on delete cascade,
 nickname text not null check(length(trim(nickname)) between 1 and 40),
 bio text not null default '' check(length(bio)<=240),
 pace text not null check(length(pace)<=30),
 trail int check(trail between 1 and 23),
 departure date,
 seeking boolean not null default false,
 check(not seeking or (trail is not null and departure is not null))
);
create table public.trek_messages (
 id bigint generated always as identity primary key,
 sender uuid not null default auth.uid() references public.trek_profiles on delete cascade,
 recipient uuid not null references public.trek_profiles on delete cascade,
 body text not null check(length(trim(body)) between 1 and 1500),
 created timestamptz not null default now(),
 check(sender<>recipient)
);
create index trek_received on public.trek_messages(recipient,id desc);
create index trek_sent on public.trek_messages(sender,id desc);
alter table public.trek_profiles enable row level security;
alter table public.trek_messages enable row level security;
revoke all on public.trek_profiles,public.trek_messages from public,anon,authenticated;
grant select,insert,update on public.trek_profiles to authenticated;
grant select,insert(recipient,body) on public.trek_messages to authenticated;
create policy profile_read on public.trek_profiles for select to authenticated using (
 id=auth.uid() or (seeking and departure >= (now() at time zone 'Asia/Ho_Chi_Minh')::date)
 or exists(select 1 from public.trek_messages m where (m.sender=auth.uid() and m.recipient=trek_profiles.id) or (m.recipient=auth.uid() and m.sender=trek_profiles.id)));
create policy own_profile on public.trek_profiles for insert to authenticated with check(id=auth.uid());
create policy edit_profile on public.trek_profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy participants on public.trek_messages for select to authenticated using(auth.uid() in (sender,recipient));
create policy send_message on public.trek_messages for insert to authenticated with check(sender=auth.uid() and exists(select 1 from public.trek_profiles p where p.id=recipient));
commit;
