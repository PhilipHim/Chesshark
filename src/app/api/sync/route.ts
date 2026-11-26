import { requireUserId } from "@/lib/server/auth";
import { getPool } from "@/lib/server/pool";
import { SYNC_TABLES } from "@/lib/syncTables";

const PULL_ROWS = 1000;
const PULL_BYTES = 3_000_000;
const allowed = new Set<string>(SYNC_TABLES);

type PushBody = {
  records?: { tbl: string; key: string; data: unknown }[];
  clear?: string[];
};

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Not signed in" }, { status: 401 });
  const since = Number(new URL(req.url).searchParams.get("since") ?? 0) || 0;
  const { rows } = await getPool().query<{ tbl: string; key: string; data: unknown; deleted: boolean; seq: string }>(
    `select tbl, key, data, deleted, seq from (
       select tbl, key, data, deleted, seq,
              sum(coalesce(octet_length(data::text), 0)) over (order by seq) as bytes
       from user_records where user_id = $1 and seq > $2 order by seq limit $3
     ) page where bytes <= $4 or seq = (select min(seq) from user_records where user_id = $1 and seq > $2)
     order by seq`,
    [userId, since, PULL_ROWS, PULL_BYTES],
  );
  const last = rows.length ? Number(rows[rows.length - 1].seq) : since;
  const { rows: rest } = await getPool().query("select 1 from user_records where user_id = $1 and seq > $2 limit 1", [
    userId,
    last,
  ]);
  return Response.json({
    records: rows.map((r) => ({ tbl: r.tbl, key: r.key, data: r.deleted ? null : r.data })),
    cursor: last,
    more: rest.length > 0,
  });
}

/**
 * Writes for one user are serialised, so `before`/`after` tell the client whether
 * anything else landed in between and it may skip pulling its own writes back.
 */
export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Not signed in" }, { status: 401 });
  const body = (await req.json()) as PushBody;
  const records = (body.records ?? []).filter((r) => allowed.has(r.tbl) && typeof r.key === "string");
  const clear = (body.clear ?? []).filter((t) => allowed.has(t));

  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [userId]);
    const before = Number(
      (await client.query("select coalesce(max(seq), 0) as m from user_records where user_id = $1", [userId])).rows[0].m,
    );
    if (clear.length) {
      await client.query(
        "update user_records set data = null, deleted = true, seq = nextval('user_records_seq') where user_id = $1 and tbl = any($2::text[])",
        [userId, clear],
      );
    }
    if (records.length) {
      await client.query(
        `insert into user_records (user_id, tbl, key, data, deleted)
         select $1, t, k, d, d is null from unnest($2::text[], $3::text[], $4::jsonb[]) as x(t, k, d)
         on conflict (user_id, tbl, key) do update
           set data = excluded.data, deleted = excluded.deleted, seq = nextval('user_records_seq')`,
        [
          userId,
          records.map((r) => r.tbl),
          records.map((r) => r.key),
          records.map((r) => (r.data == null ? null : JSON.stringify(r.data))),
        ],
      );
    }
    const after = Number(
      (await client.query("select coalesce(max(seq), 0) as m from user_records where user_id = $1", [userId])).rows[0].m,
    );
    await client.query("commit");
    return Response.json({ before, after });
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
