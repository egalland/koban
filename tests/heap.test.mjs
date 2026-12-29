import assert from "node:assert/strict";
import test from "node:test";
import { empty, play } from "../lib/game.ts";
import { hydrate, pickCoins, settle } from "../lib/coins.ts";
import { hit, rested } from "../lib/placement.ts";

const desk = { x: 19, y: 33, w: 298, h: 134 };
const phone = { x: 2, y: 8, w: 149, h: 61 };
const board = (round = "matsuri") => ({ ...empty(), round, piles: [0, 0, 0, 0] });
const heap = (b) => b.pieces.filter((p) => p.heap).map((p) => p.heap);
const span = (b) => Math.max(...heap(b).map(([x]) => x)) - Math.min(...heap(b).map(([x]) => x));
const add = (b, n, x = 0.5, y = 0.5) =>
  settle(b, pickCoins(b, -1, n), 0, 7, { zone: "tray0", x, y });

test("les pièces s’accumulent sans repositionner les précédentes, même après reconnexion", () => {
  const b = board();
  add(b, 5);
  const small = span(b);
  const first = structuredClone(b.pieces);
  add(b, 10);
  const medium = span(b);
  add(b, 50);
  assert.ok(small < medium && medium < span(b) && span(b) > 0.5);
  first.forEach((p, id) => {
    if (p.heap) assert.deepEqual(b.pieces[id], p);
  });
  const shade = b.pieces.map((_, id) => rested(b, id, desk)).sort((a, b) => a.layer - b.layer);
  assert.equal(shade.at(-1).occlusion, 0);
  assert.ok(shade[0].occlusion > 0.1);
  const copy = JSON.parse(JSON.stringify(b));
  assert.equal(hydrate(copy), false);
  assert.equal(heap(b).length, 50);
  assert.equal(new Set(heap(b).map(([x, y]) => x + "," + y)).size, 50);
  assert.equal(new Set(heap(b).map(([, , order]) => order)).size, 50);
  for (const id of b.pieces.keys()) {
    const p = rested(b, id, desk);
    const q = rested(copy, id, phone);
    assert.ok(Math.abs((p.x - desk.x) / desk.w - (q.x - phone.x) / phone.w) < 1e-10);
    assert.ok(Math.abs((p.y - desk.y) / desk.h - (q.y - phone.y) / phone.h) < 1e-10);
    assert.deepEqual([p.angle, p.layer, p.tilt], [q.angle, q.layer, q.tilt]);
  }
});

test("deux simulations d’une manche concordent et chaque manche a son propre tas", () => {
  const a = board(), b = board(), c = board("sakura");
  for (const table of [a, b, c]) add(table, 50);
  assert.deepEqual(heap(a), heap(b));
  assert.notDeepEqual(heap(a), heap(c));
});

test("le glisser-déposer s’arrête au doigt, même à deux endroits du même secteur", () => {
  const b = board();
  b.phase = "bet";
  b.n = 2;
  const player = { id: "ki", color: 2, name: "Ki" };
  const act = (action, cmd) =>
    play(b, [player], player, { action, round: b.round, grip: "hand", ...cmd }, 1000);
  for (const [from, x] of [[-1, 0.43], [0, 0.56]]) {
    assert.equal(act("lift", { from, amount: 1, coin: 2, point: { zone: "gold", x: 0.5, y: 0.5 } }), undefined);
    assert.equal(act("drop", { to: 0, slot: 7, point: { zone: "tray0", x, y: 0.45 } }), undefined);
    assert.deepEqual(b.pieces[2].heap.slice(0, 2), [x, 0.45]);
  }
});

test("le dessus du tas peut être repris à la main ou avec le bouton, même près d’un bord", () => {
  for (const [x, y] of [[0, 0], [1, 1], [0, 1], [1, 0]]) {
    const b = board();
    add(b, 50, x, y);
    const [top] = pickCoins(b, 0, 1);
    for (const rect of [desk, phone, { x: 5, y: 7, w: 198, h: 41 }]) {
      for (const id of b.pieces.keys()) {
        const p = rested(b, id, rect);
        const radius = p.w * 0.84;
        assert.ok(p.x - radius >= rect.x && p.x + radius <= rect.x + rect.w);
        assert.ok(p.y - radius >= rect.y && p.y + radius <= rect.y + rect.h);
      }
      const tip = rested(b, top, rect);
      assert.equal(tip.layer, 49);
      assert.equal(hit(b, 0, tip.x, tip.y, rect), top);
    }
    b.hands = [{ ids: [top] }];
    const p = rested(b, top, desk);
    assert.notEqual(hit(b, 0, p.x, p.y, desk), top);
    assert.equal(pickCoins(b, 0, 50).length, 49);
  }
});

test("la reprise des anciens salons conserve les pièces, les mains et les mises", () => {
  const b = board();
  add(b, 10);
  for (const piece of b.pieces) delete piece.heap;
  b.hands = [{ ids: [0] }];
  const previous = structuredClone(b);
  assert.equal(hydrate(b), true);
  assert.equal(heap(b).length, 10);
  assert.deepEqual(b.hands, previous.hands);
  assert.deepEqual(b.piles, previous.piles);
  assert.deepEqual(b.pieces.map(({ zone, slot }) => ({ zone, slot })), previous.pieces);
  assert.equal(hydrate(b), false);
});
