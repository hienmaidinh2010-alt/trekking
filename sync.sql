create extension if not exists http with schema extensions;
create extension if not exists pg_cron;
create schema if not exists trek_private;
revoke all on schema trek_private from public, anon, authenticated;
create or replace function trek_private.import_snapshot() returns date
language plpgsql set search_path='' as $$
declare r extensions.http_response; data jsonb; d date; today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select * into r from extensions.http_get('https://raw.githubusercontent.com/hienmaidinh2010-alt/trekking/main/data/latest.json'::varchar);
  if r.status <> 200 then raise exception 'Snapshot HTTP %',r.status; end if;
  data := r.content::jsonb;
  d := (data->>'day')::date;
  if d is null or d not between today-1 and today
    or jsonb_typeof(data#>'{payload,offers}') is distinct from 'array'
    or exists(select from generate_series(1,10) i where jsonb_typeof(data#>array['payload','weather',i::text,'temperature_2m']) is distinct from 'number')
    or exists(select from jsonb_array_elements(data#>'{payload,offers}') a where coalesce(a->>'url','') !~ '^https://')
    then raise exception 'Invalid snapshot'; end if;
  insert into public.snapshots(day,payload) values(d,data->'payload')
    on conflict(day) do update set payload=excluded.payload;
  return d;
end $$;
revoke all on function trek_private.import_snapshot() from public,anon,authenticated;
select cron.schedule('trek-daily','15,45 23,0,1 * * *', 'select trek_private.import_snapshot()');
