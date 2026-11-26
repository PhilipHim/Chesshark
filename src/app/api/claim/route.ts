import { requireUserId } from "@/lib/server/auth";
import { getPool } from "@/lib/server/pool";

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Not signed in" }, { status: 401 });
  const { username } = (await req.json()) as { username?: string };
  const name = (username ?? "").trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,25}$/.test(name)) return Response.json({ error: "That is not a valid chess.com name." }, { status: 400 });

  const pool = getPool();
  const { rows } = await pool.query<{ user_id: string }>(
    `insert into chesscom_claims (username, user_id) values ($1, $2)
     on conflict (username) do update set username = excluded.username
     returning user_id`,
    [name, userId],
  ).catch(async (e: { code?: string }) => {
    // user_id is unique: this account already holds another name, so release it first.
    if (e.code !== "23505") throw e;
    await pool.query("delete from chesscom_claims where user_id = $1 and username <> $2", [userId, name]);
    return pool.query<{ user_id: string }>(
      `insert into chesscom_claims (username, user_id) values ($1, $2)
       on conflict (username) do update set username = excluded.username
       returning user_id`,
      [name, userId],
    );
  });
  if (rows[0]?.user_id !== userId) {
    return Response.json({ error: "This chess.com name already belongs to another account." }, { status: 409 });
  }
  return Response.json({ ok: true, username: name });
}
