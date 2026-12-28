import { getChatGPTUser } from "@/app/chatgpt-auth";
import { preflight, serve } from "@/lib/pages-access";
import { scoreSQL, settleScores, type ScoreMember } from "@/lib/scoring-server";
import { pointOf, renew, readyHand } from "@/lib/coins";
import { env } from "cloudflare:workers";
import { advance, empty, play, reveal, type Hidden } from "@/lib/game";
import { CAP, type Command, type Person, type Pointer, type Reply, type View, type Point } from "@/lib/types";
export const dynamic = "force-dynamic";
type Member = Person & ScoreMember & { key: string; joined: number; ops: string[] };
type State = { title: string; locked: boolean; solo: boolean; people: Member[]; game: Hidden };
type Row = { id: string; code: string; state: string; version: number; updated: number };
type Ping = { player: string; point: string | null; seen: number };
const TTL = 60 * 60 * 1000;
const json = (data: Reply, status = 200) => Response.json(data, { status });
const gone = () => json({ expired: true, error: "Ce salon a expiré. Rejoins une nouvelle partie." }, 410);
const clean = (v: unknown, n: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, n)
    : "";
function freshCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
  ).join("");
}
function member(input: Command, people: Member[], now: number): Member {
  const name = clean(input.name, 20) || "Rōnin";
  let unique = name;
  for (let n = 2; people.some((p) => p.name.toLowerCase() === unique.toLowerCase()); n++)
    unique = name.slice(0, 17) + " " + n;
  return {
    id: crypto.randomUUID(),
    key: crypto.randomUUID(),
    name: unique,
    joined: now,
    ops: [],
    color: [0, 1, 2, 3, 4, 5].find((i) => !people.some((p) => p.color === i)) ?? 0,
  };
}
function view(r: Row, s: State, me: string, now: number, points: Ping[] = []): View {
  const people = s.people.map(({ id, name, color }) => ({ id, name, color }));
  const identity = s.people.find((p) => p.id === me);
  const cursors: Pointer[] = points.flatMap(({ player, seen, point }) =>
    point && player !== me && seen > now - 12800 && people.some((p) => p.id === player)
      ? [{ ...JSON.parse(point), player, at: seen }]
      : [],
  );
  return {
    id: r.id,
    code: s.solo ? "" : r.code,
    me,
    people,
    credit:
      s.game.phase !== "end"
        ? undefined
        : identity?.watched === s.game.round
          ? "spectator"
          : identity?.owner
            ? "account"
            : "guest",
    receipts: identity?.receipts,
    title: s.title,
    locked: s.locked,
    solo: s.solo,
    game: reveal(s.game, now),
    cursors,
    now,
    version: r.version,
  };
}
function pointJson(input?: Point | null) {
  const p = pointOf(input);
  return p ? JSON.stringify(p) : null;
}

export function OPTIONS(request: Request) {
  return preflight(request, "game");
}

export function GET(request: Request) {
  return serve(request, "game", list);
}

async function list() {
  const db = env.DB!;
  const now = Date.now();
  const data = await db
    .prepare("SELECT id,state FROM rooms WHERE listed=1 AND updated>? ORDER BY updated DESC LIMIT 100")
    .bind(now - 48000)
    .all<{ id: string; state: string }>();
  return json({
    rooms: data.results.map(({ id, state }) => {
      const { title, locked, people, game } = JSON.parse(state) as State;
      return { id, title, locked, phase: game.phase, count: people.length };
    }),
  });
}
async function handle(input: Command, owner?: string) {
  const db = env.DB!;
  const { action, room, key } = input;
  const now = Date.now();
  if (action === "create" || action === "solo") {
    const p = member(input, [], now),
      solo = action === "solo";
    p.owner = owner;
    const s: State = {
      title: clean(input.title, 36) || "Dojo de " + p.name,
      locked: solo || input.locked === true,
      solo,
      people: [p],
      game: empty(),
    };
    if (solo) play(s.game, s.people, p, { action: "start", round: s.game.round }, now);
    const r = {
      id: crypto.randomUUID(),
      code: freshCode(),
      state: JSON.stringify(s),
      updated: now,
      version: 1,
    };
    await db.batch([
      db
        .prepare("DELETE FROM rooms WHERE id IN (SELECT id FROM rooms WHERE updated<? LIMIT 100)")
        .bind(now - TTL),
      db
        .prepare("INSERT INTO rooms(id,code,state,version,updated,listed) VALUES(?,?,?,1,?,?)")
        .bind(r.id, r.code, r.state, now, +!solo),
    ]);
    return json({ view: view(r, s, p.id, now), session: { room: r.id, key: p.key } });
  }
  const join = action === "join";
  const code = clean(input.code, 8).toUpperCase();
  if (join && code && !/^[A-HJ-NP-Z2-9]{6}$/.test(code))
    return json({ error: "Le code contient six lettres ou chiffres." }, 400);
  if (!join && typeof key !== "string") return gone();
  if (!code && typeof room !== "string") return gone();
  const op = clean(input.op, 40);
  // A concurrent write always replays the operation against the latest committed position.
  for (let tries = 0; tries < 8; tries++) {
    const byCode = join && code;
    const r = await db
      .prepare(byCode ? "SELECT * FROM rooms WHERE code=?" : "SELECT * FROM rooms WHERE id=?")
      .bind(byCode ? code : room || "")
      .first<Row>();
    if (!r || r.updated < now - TTL)
      return join ? json({ error: "Code incorrect ou salon fermé." }, 404) : gone();
    const s = JSON.parse(r.state) as State;
    if (join && (s.solo || (s.locked && code !== r.code) || (room && room !== r.id)))
      return json({ error: "Code incorrect ou salon verrouillé." }, 403);
    let p = join ? undefined : s.people.find((u) => u.key === key);
    if (!join && (!p || (p.owner && p.owner !== owner))) return gone();
    let points: Ping[] = [];
    if (!s.solo) {
      const read = db.prepare("SELECT player,point,seen FROM presence WHERE room=?").bind(r.id);
      if (p && "point" in input) {
        const write = db
          .prepare(
            "INSERT INTO presence(room,player,point,seen) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE id=?) ON CONFLICT(room,player) DO UPDATE SET point=excluded.point,seen=excluded.seen WHERE excluded.seen>=presence.seen",
          )
          .bind(r.id, p.id, pointJson(input.point), now, r.id);
        points = (await db.batch<Ping>([write, read]))[1].results;
      } else points = (await read.all<Ping>()).results;
    }
    const before = s.people.length;
    s.people = s.people.filter(
      (u) => p === u || now - Math.max(u.joined, points.find((pt) => pt.player === u.id)?.seen || 0) < 42000,
    );
    if (join && !s.people.length) return json({ error: "Ce salon vient de fermer." }, 404);
    let dirty = before !== s.people.length || now - r.updated > 12000;
    let error: string | undefined;
    const wasPlaying = s.game.phase !== "end";
    if (advance(s.game, s.people, now)) dirty = true;
    const final = wasPlaying && s.game.phase === "end" ? settleScores(s.game, s.people) : null;
    if (p && action === "sync") {
      if (input.resume === true && s.game.hands.some((h) => h.player === p!.id)) {
        s.game.hands = s.game.hands.filter((h) => h.player !== p!.id);
        dirty = true;
      } else if (renew(s.game, p, pointOf(input.point), now)) dirty = true;
    }
    if (join) {
      if (s.people.length >= CAP) return json({ error: "Le salon est complet." }, 409);
      p = member(input, s.people, now);
      p.owner = owner;
      // Arriver après la clôture des mises ne rapporte rien pour ce verdict.
      if (s.game.phase === "end" || s.game.phase === "suspense") p.watched = s.game.round;
      s.people.push(p);
      dirty = true;
    } else if (p && action === "leave") {
      s.people = s.people.filter((q) => q.id !== p!.id);
      readyHand(s.game, s.people, now);
      dirty = true;
    } else if (p && action !== "sync" && !(op && p.ops.includes(op))) {
      if (action === "lock" && p.id === s.people[0].id && !s.solo) {
        s.locked = !!input.locked;
      } else {
        const hands = s.game.hands.length;
        error = play(s.game, s.people, p, input, now);
        if (hands !== s.game.hands.length) dirty = true;
      }
      if (!error) {
        dirty = true;
        if (op) p.ops = [op, ...p.ops.slice(0, 14)];
      }
    }
    if (!p) return gone();
    if (dirty) {
      const query = s.people.length
        ? db
            .prepare("UPDATE rooms SET state=?,version=version+1,updated=? WHERE id=? AND version=?")
            .bind(JSON.stringify(s), now, r.id, r.version)
        : db.prepare("DELETE FROM rooms WHERE id=? AND version=?").bind(r.id, r.version);
      const awards = final
        ? final.owners.map((id) =>
            db.prepare(scoreSQL).bind(id, Number(final.gain > 0), final.gain, final.gain, r.id, r.version),
          )
        : [];
      const updated = awards.length ? (await db.batch([...awards, query]))[awards.length] : await query.run();
      // Deleting the last seat cascades to its cursor rows. Zero alone
      // means another request already moved the room past this version.
      if (updated.meta.changes === 0) continue;
      r.version++;
      if (action === "leave") {
        if (s.people.length)
          await db.prepare("DELETE FROM presence WHERE room=? AND player=?").bind(r.id, p.id).run();
        return json({});
      }
    }
    return json({
      view: view(r, s, p.id, now, points),
      session: join ? { room: r.id, key: p.key } : undefined,
      error,
    });
  }
  return json({ error: "Les mises se croisent. Réessaie." }, 409);
}
export function POST(request: Request) {
  return serve(request, "game", (owner) => command(request, owner), getChatGPTUser);
}

async function command(request: Request, owner?: string) {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json")
    return json({ error: "Format invalide." }, 400);
  const raw = await request.text();
  if (raw.length > 1500) return json({ error: "Requête trop longue." }, 400);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return json({ error: "Format invalide." }, 400);
  }
  if (!input || typeof input.action !== "string") return json({ error: "Commande invalide." }, 400);
  return handle(input, owner);
}
