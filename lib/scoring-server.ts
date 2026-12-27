import type { Board } from "./types.ts";
import { K } from "./types.ts";
import type { Receipt } from "./score.ts";

export type ScoreMember = { owner?: string; watched?: string; receipts?: Receipt[] };

// À appeler lors de l'unique passage à « end », avant tout départ ou redémarrage.
// g.won contient déjà le multiplicateur du sceau et se mesure en pièces.
export function settleScores(game: Pick<Board, "phase" | "round" | "won" | "n">, players: ScoreMember[]) {
  const owners = new Set<string>();
  const gain = game.n === 8 && game.won > 0 ? game.won * K : 0;
  if (game.phase === "end")
    for (const p of players) {
      if (p.watched === game.round) continue;
      if (p.owner) owners.add(p.owner);
      else p.receipts = [...(p.receipts || []).slice(-2), { round: game.round, gain }];
    }
  return { owners: [...owners], gain };
}

// Ces écritures et le changement de version du salon forment une seule transaction D1.
// Un verdict concurrent qui a perdu la course n'insère rien, même au premier gain.
export const scoreSQL = `INSERT INTO scores(owner,played,wins,total,best)
SELECT ?,1,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE id=? AND version=?)
ON CONFLICT(owner) DO UPDATE SET played=scores.played+1, wins=scores.wins+excluded.wins,
 total=scores.total+excluded.total, best=MAX(scores.best,excluded.best)`;

export const rankingSQL = `SELECT alias,wins,total,owner=? AS mine FROM scores
  WHERE alias IS NOT NULL AND wins>0
  ORDER BY wins DESC, total DESC, alias COLLATE NOCASE LIMIT 10`;
export const visibilitySQL = `INSERT INTO scores(owner,alias) VALUES(?,?)
  ON CONFLICT(owner) DO UPDATE SET alias=excluded.alias`;

export function publicName(value: unknown) {
  if (typeof value !== "string") return null;
  const label = value.normalize("NFC").trim().replace(/ +/g, " ");
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'_-]{0,19}$/u.test(label) ? label : null;
}
