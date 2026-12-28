import test from "node:test";
import assert from "node:assert/strict";
import { bloomSize, easeLight, grainMap, lightCue, reflection, sweep } from "../lib/lighting.ts";

test("Le plateau garde tous les indices de résultat éteints jusqu’au verdict", () => {
  for (const phase of ["welcome", "lobby", "theme", "think", "bet", "suspense"]) {
    const cue = lightCue(phase);
    assert.deepEqual(lightCue(phase, -0.61), cue);
    assert.deepEqual(lightCue(phase, 0.69), cue);
    assert.equal(cue.victory, 0);
  }
  assert.ok(lightCue("suspense").night > lightCue("bet").night);
  for (const phase of ["answer", "end"]) {
    const lost = lightCue(phase, -0.61),
      one = lightCue(phase, -0.2366),
      partial = lightCue(phase, 0.085),
      full = lightCue(phase, 0.69);
    assert.ok(lost.victory < 0 && one.victory > 0);
    assert.ok(lost.night > one.night && one.night > partial.night && partial.night > full.night);
    assert.ok(lost.lamps < one.lamps && one.lamps < partial.lamps && partial.lamps < full.lamps);
  }
});
test("Les changements d’éclairage suivent le temps écoulé et respectent les mouvements réduits", () => {
  const a = easeLight(1, 0.08, 0.2, false),
    b = easeLight(easeLight(1, 0.08, 0.1, false), 0.08, 0.1, false);
  assert.ok(Math.abs(a - b) < 1e-8);
  assert.ok(a > 0.08 && a < 1);
  assert.equal(easeLight(0.5, 1, 0, true), 1);
  assert.equal(easeLight(0.5, 1, -1, false), 0.5);
  assert.ok(sweep(0) < 0 && sweep(0.95) > 0.25 && sweep(1.82) < 1 && sweep(2.23) > 1);
  assert.equal(sweep(6), sweep(8.5));
  assert.ok(Math.abs(sweep(1) - sweep(9.64)) < 1e-6);
});
test("Le halo est calculé dans une image réduite, y compris en haute définition", () => {
  for (const [w, h] of [
    [1, 1],
    [9, 9],
    [360, 122],
    [1920, 1080],
    [320, 642],
    [3840, 2160],
    [7680, 4320],
    [16384, 53],
  ]) {
    const [x, y] = bloomSize(w, h);
    assert.ok(x * y <= 60000 && x > 0 && y > 0);
    assert.ok(x <= Math.max(1, w / 4) && y <= Math.max(1, h / 4));
    if (w > 100 && h > 100) assert.ok(Math.abs(x / y / (w / h) - 1) < 0.04);
  }
});
test("Or et laque partagent un grain stable, des pentes en deux axes et une rugosité non uniforme", () => {
  const map = grainMap();
  assert.equal(map.length, 4 * 256 * 256);
  assert.deepEqual(grainMap(), map);
  for (let i = 0; i < 4; i++) {
    const channel = map.filter((_, k) => k % 4 === i);
    assert.ok(new Set(channel).size > 50);
    if (i < 2) assert.ok(Math.abs(channel.reduce((a, v) => a + v, 0) / channel.length - 128) < 0.2);
  }
});
const pits = [
  { x: 0, y: 0, w: 220, h: 125 },
  { x: 225, y: 0, w: 220, h: 125 },
];
const bank = { x: 8, y: 156, w: 426, h: 89 };
const k = { x: 168, y: 52, w: 37, tilt: 0.29, face: 0, angle: 0.28, float: 0, layer: 0, shade: 1 };
test("Un miroir reste cadré dans la trappe fermée qui porte la pièce", () => {
  const at = (change, angles = [0, 0]) => reflection({ ...k, ...change }, pits, angles, bank);
  const a = at({}),
    b = at({ x: 229 }, [0.96, 0]);
  assert.ok(a.left > 0 && a.right < 220 && b.left > 225 && b.right < 445);
  assert.ok(a.top > 0 && a.bottom < 125 && a.opacity > 0 && a.opacity < 0.5);
  assert.ok(at({ float: 1, layer: 41 }).y > a.y);
  assert.ok(at({ layer: 5 }).opacity < a.opacity);
  assert.equal(at({ x: 220 }), undefined);
  assert.equal(at({ x: 222.5 }), undefined);
  assert.equal(at({}, [0.12, 0]), undefined);
  assert.equal(at({ shade: 0.47 }), undefined);
  assert.equal(at({ w: 1.9 }), undefined);
});
test("Le plateau reflète une poignée levée sans la dédoubler au repos ni dans les commandes", () => {
  const reflect = (y, lift = 1) => reflection({ ...k, y, float: lift }, pits, [0, 0], bank);
  assert.equal(reflect(163, 0), undefined);
  assert.equal(reflect(147), undefined);
  assert.equal(reflect(246), undefined);
  assert.equal(reflection({ ...k, y: 190, float: 1 }, pits, [0, 0]), undefined);
  const r = reflect(168);
  assert.ok(r.left > bank.x && r.right < bank.x + bank.w);
  assert.ok(r.top > bank.y && r.bottom < bank.y + bank.h);
});
