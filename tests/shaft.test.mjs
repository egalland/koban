import test from "node:test";
import assert from "node:assert/strict";
import { project, dust, freeFall } from "../app/scene/shaft.ts";

test("La perspective du puits resserre chaque travée vers le point de fuite de l’or", () => {
  for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    let previous = project(x, y, 0);
    assert.deepEqual(previous, { x, y, scale: 1 });
    for (const depth of [0.1, 0.5, 1, 2, 4, 8, 1000]) {
      const current = project(x, y, depth);
      assert.ok(current.scale < previous.scale);
      assert.ok(Math.abs(current.x - 0.5) < Math.abs(previous.x - 0.5));
      assert.ok(Math.abs(current.y - 0.58) < Math.abs(previous.y - 0.58));
      previous = current;
    }
  }
});

test("les pièces basculent, se réduisent et disparaissent au fond du puits", () => {
  const rect = { x: 16, y: 20, w: 285, h: 142 };
  const start = { id: 8, x: 83, y: 67, w: 32, angle: -0.5, tilt: 0.32, face: 0, shade: 1 };
  let before = start;
  for (const age of [0.35, 0.66, 0.95, 1.16]) {
    const coin = { ...start };
    assert.ok(freeFall(coin, rect, age));
    assert.ok(coin.w < before.w && coin.shade < before.shade && coin.tilt > before.tilt);
    before = coin;
  }
  assert.ok(Math.abs(before.x - rect.x - rect.w * 0.5) < 14);
  assert.ok(Math.abs(before.y - rect.y - rect.h * 0.58) < 10);
  assert.equal(freeFall({ ...start }, rect, 1.52), false);
});

test("La poussière d’or respecte les charnières décalées et les animations réduites", () => {
  function motes(t, i) {
    const points = [];
    dust(t, i, (x, y, size) => points.push({ x, y, size }));
    return points;
  }
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(motes(0, i), []);
    assert.deepEqual(motes(i * 0.138 + 0.08, i), []);
    assert.deepEqual(motes(1.9, i), []);
    const start = motes(i * 0.138 + 0.5, i);
    const end = motes(i * 0.138 + 0.94, i);
    assert.deepEqual(start, motes(i * 0.138 + 0.5, i));
    assert.equal(start.length, 28);
    assert.equal(end.length, start.length);
    const radius = (p) => Math.hypot(p.x - 0.5, p.y - 0.58);
    start.forEach((p, index) => {
      assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1 && p.size > 0);
      assert.ok(radius(end[index]) < radius(p));
    });
  }
});
