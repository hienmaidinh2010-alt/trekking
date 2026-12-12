create table entries(
 id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references auth.users on delete cascade,
 trail int not null check(trail between 1 and 10), kind text not null check(kind in ('review','comment','diary','favorite')),
 body text not null default '' check(length(body)<=3000 and (kind='favorite' or length(trim(body))>0)),
 stars int check(stars between 1 and 5), check((kind='review')=(stars is not null)),
 created timestamptz default now() not null
);
create unique index once_only on entries(author,trail,kind) where kind in ('favorite','review');
alter table entries enable row level security;
revoke all on entries from anon,authenticated;
grant select on entries to anon,authenticated;
grant insert(trail,kind,body,stars),delete on entries to authenticated;
revoke insert on entries from authenticated;
grant insert(trail,kind,body,stars) on entries to authenticated;
create policy read_entries on entries for select using(kind in ('review','comment') or author=auth.uid());
create policy write_own on entries for insert to authenticated with check(author=auth.uid());
create policy remove on entries for delete to authenticated using(author=auth.uid() or (kind in ('review','comment') and auth.jwt()->'app_metadata'->>'role'='admin'));
create table snapshots(day date primary key, payload jsonb not null);
alter table snapshots enable row level security;
revoke all on snapshots from anon,authenticated;
grant select on snapshots to anon, authenticated;
grant all on snapshots to service_role;
create policy published on snapshots for select using(true);
