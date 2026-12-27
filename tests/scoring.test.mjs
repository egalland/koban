import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { settleScores, scoreSQL, rankingSQL, publicName, visibilitySQL } from "../lib/scoring-server.ts";
import { guestBook, addReceipts } from "../lib/score.ts";
import { replique, repliques } from "../lib/repliques.ts";
import { empty, reveal } from "../lib/game.ts";
function store() {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../drizzle/", import.meta.url);
  for (const sql of readdirSync(dir)
    .filter((s) => s.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(new URL(sql, dir), "utf8"));
  }
  db.exec("INSERT INTO rooms(id,code,state,updated,version,listed) VALUES('dojo','ABC123','{}',0,1,1)");
  return db;
}
test("salon partagé, victoire unique par compte et par version, score réel du sceau", () => {
  const db = store(),
    profiles = [{ owner: "a" }, { owner: "a" }, { owner: "b" }, { owner: "c", watched: "r1" }, {}];
  const finish = (round, won, version) => {
    const { owners, gain } = settleScores({ phase: "end", round, won, n: 8 }, profiles);
    db.exec("BEGIN");
    owners.forEach((u) => db.prepare(scoreSQL).run(u, Number(gain > 0), gain, gain, "dojo", version));
    const changes = db
      .prepare("UPDATE rooms SET version=version+1 WHERE id='dojo' AND version=?")
      .run(version).changes;
    db.exec("COMMIT");
    return changes;
  };
  assert.equal(finish("r1", 100, 1), 1);
  assert.equal(finish("r1", 100, 1), 0);
  assert.equal(finish("r2", 10, 2), 1);
  assert.equal(finish("r3", 0, 3), 1);
  const score = (key) => ({
    ...db.prepare("SELECT played,wins,total,best FROM scores WHERE owner=?").get(key),
  });
  assert.deepEqual(score("a"), { played: 3, wins: 2, total: 550000, best: 500000 });
  assert.deepEqual(score("a"), score("b"));
  assert.deepEqual(score("c"), { played: 2, wins: 1, total: 50000, best: 50000 });
  assert.deepEqual(db.prepare(rankingSQL).all(null), []);
  for (const id of ["a", "c"]) db.prepare(visibilitySQL).run(id, "Ren");
  const leaders = db.prepare(rankingSQL).all("c");
  assert.deepEqual(
    leaders.map((r) => [r.wins, r.mine]),
    [
      [2, 0],
      [1, 1],
    ],
  );
  assert.ok(!("owner" in leaders[0]));
  db.prepare(visibilitySQL).run("a", null);
  assert.equal(db.prepare(rankingSQL).all(null).length, 1);
  assert.equal(score("a").total, 550000);
  db.close();
});
test("pas de gain intermédiaire, cumuls invités idempotents, scores distincts", () => {
  const guest = {},
    watcher = { watched: "last" };
  const saved = { phase: "answer", n: 7, won: 50, round: "7" };
  assert.deepEqual(settleScores(saved, [guest, { owner: "a" }]).owners, []);
  assert.equal(guest.receipts, undefined);
  settleScores({ ...saved, phase: "end", n: 8, round: "last" }, [guest, watcher]);
  assert.equal(watcher.receipts, undefined);
  const a = addReceipts(guestBook(""), guest.receipts);
  const b = addReceipts(guestBook(JSON.stringify(a)), [...guest.receipts, { round: "r2", gain: 0 }]);
  assert.deepEqual(b, { wins: 1, total: 250000, best: 250000, played: 2, recent: ["r2", "last"] });
  assert.equal(guestBook("invalide").wins, 0);
});
test("le pseudonyme du classement est explicite et limité", () => {
  for (const bad of ["", "   ", null, "a@b.fr", "https://example.test", "x".repeat(21), {}, 12, "ab\u200e"])
    assert.equal(publicName(bad), null);
  assert.equal(publicName("   Rōnin  2 "), "Rōnin 2");
  assert.equal(publicName("碧い侍"), "碧い侍");
});
test("Genzō varie ses répliques, les garde secrètes et s’adresse à l’équipe", () => {
  assert.ok(Object.values(repliques).flat().length >= 100);
  for (const [kind, list] of Object.entries(repliques)) {
    const g = empty();
    const said = Array.from(list, () => replique(g, kind));
    assert.equal(new Set(said).size, list.length);
    assert.equal("said" in reveal(g), false);
    for (let i = 0; i < 8; i++) assert.ok(replique(g, kind, true));
  }
});
