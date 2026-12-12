import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(
  `create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);grant usage on schema auth to authenticated,anon;
create function auth.uid() returns uuid language sql as $$select current_setting('app.id',true)::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');` +
    read("schema.sql", "utf8"),
);
await db.exec(
  "set role authenticated;set app.id='00000000-0000-0000-0000-000000000001';insert into entries(trail,kind,body) values(1,'diary','private'),(1,'comment','test'),(2,'favorite','')",
);
await assert.rejects(
  db.exec("insert into entries(trail,kind) values(2,'favorite')"),
);
await assert.rejects(
  db.exec(
    "insert into entries(trail,kind,stars,body) values(2,'review',6,'x')",
  ),
);
await db.exec("set app.id='00000000-0000-0000-0000-000000000002'");
assert.equal((await db.query("select * from entries")).rows.length, 1);
assert.equal(
  (await db.query("delete from entries returning id")).rows.length,
  0,
);
await db.exec("set role anon");
assert.equal((await db.query("select * from entries")).rows.length, 1);
await db.close();
console.log("RLS and constraints OK");
