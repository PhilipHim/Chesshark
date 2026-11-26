// Creates the app tables next to the Better Auth tables.
// Run: node --env-file=.env.local scripts/db-setup.mjs
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL });
await client.connect();
await client.query(`
  create sequence if not exists user_records_seq;
  create table if not exists user_records (
    user_id text not null,
    tbl text not null,
    key text not null,
    data jsonb,
    deleted boolean not null default false,
    seq bigint not null default nextval('user_records_seq'),
    primary key (user_id, tbl, key)
  );
  create index if not exists user_records_user_seq on user_records (user_id, seq);
  create table if not exists chesscom_claims (
    username text primary key,
    user_id text not null unique,
    claimed_at timestamptz not null default now()
  );
`);
await client.end();
console.log("App tables ready.");
