import test from "node:test";
import assert from "node:assert/strict";
import { advance, empty, play } from "../lib/game.ts";
import { bank, freeIds, GRIP_MS, hydrate, pickCoins, pointOf, renew, settle } from "../lib/coins.ts";
import { cell, hit, rested, zoneId } from "../lib/placement.ts";
const p = [
  { id: "jade", name: "Jade", color: 0 },
  { id: "akio", name: "Akio", color: 1 },
];
const point = { zone: "gold", x: 0.7, y: 0.4 };
function setup() {
  const g = empty();
  const turn = (i, action, c = {}, now = 1000) => play(g, p, p[i], { round: g.round, action, ...c }, now);
  turn(0, "start");
  turn(0, "vote", { to: 0 });
  turn(1, "vote", { to: 1 });
  turn(0, "ready");
  assert.equal(g.phase, "bet");
  const lift = (i, coin, amount = 1, from = -1) =>
    turn(i, "lift", { coin, amount, from, grip: "g" + i, point });
  const drop = (i, to, slot = 3) => turn(i, "drop", { to, slot, grip: "g" + i });
  return { g, turn, lift, drop };
}
function intact(g) {
  assert.equal(g.pieces.length, g.total);
  assert.deepEqual(
    g.piles,
    g.options.map((_, z) => g.pieces.filter((a) => a.zone === z).length),
  );
  assert.ok(g.piles.includes(0));
  const held = g.hands.flatMap((h) => h.ids);
  const all = [...held, ...[-1, ...g.piles.keys()].flatMap((z) => freeIds(g, z))];
  assert.equal(new Set(all).size, g.total);
  assert.equal(all.length, g.total);
  const cells = new Map();
  for (const a of g.pieces) {
    assert.ok(a.slot >= 0 && a.slot < (a.zone === -1 ? 10 : 15));
    const key = a.zone + "-" + a.slot;
    cells.set(key, (cells.get(key) || 0) + 1);
    assert.ok(cells.get(key) <= 5);
  }
}
test("deux joueurs tiennent des pièces distinctes et les reposent dans l’ordre inverse", () => {
  const { g, turn, lift, drop } = setup();
  assert.equal(lift(0, 7, 5), undefined);
  assert.ok(lift(1, 7));
  assert.ok(lift(0, 9));
  assert.ok(turn(1, "drop", { to: 1, grip: "g0" }));
  assert.equal(lift(1, 14, 10), undefined);
  assert.equal(freeIds(g, -1).length, 35);
  assert.ok(turn(0, "validate"));
  assert.ok(turn(0, "clear"));
  intact(g);
  assert.equal(drop(1, 2, 12), undefined);
  assert.equal(drop(0, 0, 9), undefined);
  assert.deepEqual(g.piles, [5, 0, 10, 0]);
  assert.equal(g.pieces[7].slot, 9);
  assert.equal(g.pieces[14].slot, 12);
  assert.ok(drop(1, 1));
  intact(g);
});
test("le dernier emplacement reste vide et un dépôt rejeté rend toutes les pièces", () => {
  const { g, turn, lift, drop } = setup();
  for (let to = 0; to < 3; to++) turn(0, "move", { to, amount: 5 });
  lift(0, 22, 10);
  const before = structuredClone(g.pieces);
  assert.match(drop(0, 3), /vide/);
  assert.equal(g.hands.length, 0);
  assert.deepEqual(g.pieces, before);
  lift(0, 22, 10);
  assert.ok(drop(0, 99));
  assert.deepEqual(g.pieces, before);
  lift(1, 22, 1);
  turn(1, "cancel", { grip: "g1" });
  assert.deepEqual(g.pieces, before);
  intact(g);
});
test("expiration, départ ou gong libèrent la main et une activité valide la prolonge", () => {
  const { g, lift } = setup();
  lift(0, 1);
  lift(1, 8);
  assert.equal(renew(g, p[0], { ...point, grip: "g1" }, 5000), false);
  assert.equal(renew(g, p[0], { ...point, grip: "g0" }, 5000), true);
  assert.ok(advance(g, p, 1001 + GRIP_MS));
  assert.deepEqual(
    g.hands.map((h) => h.player),
    [p[0].id],
  );
  assert.ok(advance(g, p.slice(1), 1002 + GRIP_MS));
  assert.equal(g.hands.length, 0);
  lift(0, 4);
  advance(g, p, g.until);
  assert.equal(g.phase, "suspense");
  assert.equal(g.hands.length, 0);
  intact(g);
});
test("une mise déjà validée reste sur sa trappe lorsqu’une main ne s’est pas reposée au gong", () => {
  const { g, lift, drop } = setup();
  lift(0, 0, 5);
  drop(0, 1);
  lift(0, 0, 1, 1);
  g.hands[0].expires = g.until + 500;
  advance(g, p, g.until);
  assert.equal(g.piles[1], 5);
  assert.equal(g.hands.length, 0);
  assert.ok(drop(0, 2));
  intact(g);
});
test("migration d’un salon sans objets 3D, conservation des montants et du sceau", () => {
  const { g } = setup();
  delete g.pieces;
  delete g.hands;
  g.piles = [11, 4, 0, 23];
  g.on = 0;
  g.fixed = true;
  assert.equal(hydrate(g), true);
  intact(g);
  assert.equal(hydrate(g), false);
  settle(g, pickCoins(g, -1, 5), 2);
  assert.equal(g.on, 0);
  intact(g);
});
test("les mouvements en rafale, y compris les repositionnements, conservent le trésor", () => {
  const { g } = setup();
  for (let i = 0; i < 1400; i++) {
    const from = ((i * 17) % 5) - 1;
    const source = freeIds(g, from);
    if (!source.length) continue;
    const chosen = pickCoins(g, from, [1, 5, 10, 50][i % 4], source[(i * 53) % source.length]);
    settle(g, chosen, ((i % 7) % 5) - 1, i % 15);
    intact(g);
  }
});
test("en finale une seule prise déplace toute la réserve ou toute la mise", () => {
  const { g, lift, drop } = setup();
  g.n = 8;
  g.total = 13;
  g.pieces = bank(13);
  g.options = ["A", "B"];
  g.piles = [0, 0];
  lift(0, 1);
  assert.equal(g.hands[0].ids.length, 13);
  assert.ok(lift(1, 9));
  drop(0, 0);
  assert.deepEqual(g.piles, [13, 0]);
  lift(1, 1, 1, 0);
  drop(1, 1);
  assert.deepEqual(g.piles, [0, 13]);
  intact(g);
});
test("ciblage sur mobile et ordinateur, et traitement des coordonnées incorrectes", () => {
  const { g } = setup();
  for (const [w, h] of [
    [225, 49],
    [971, 100],
  ]) {
    const b = { x: 3, y: 9, w, h };
    const pos = rested(g, 14, b);
    assert.equal(hit(g, -1, pos.x, pos.y, b), 14);
  }
  assert.equal(cell(1, 1), 14);
  assert.equal(cell(0.5, 0.5), 7);
  assert.equal(zoneId("tray2"), 2);
  assert.equal(zoneId("gold"), -1);
  assert.equal(zoneId("fake999"), -2);
  assert.equal(pointOf({ ...point, x: NaN }), null);
  assert.equal(pointOf({ ...point, zone: 'bad"]' }), null);
  assert.equal(pointOf({ ...point, drag: 1234 }).drag, 0);
});
