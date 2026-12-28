import test from "node:test";
import assert from "node:assert/strict";
import { duration, props, programme } from "../lib/interlude.ts";
import { gestures } from "../lib/gesture.ts";
import { visits } from "../lib/visits.ts";
import { trip, material, slot, dock, wheelAt, finishStep } from "../lib/stagecraft.ts";
const tools = props.filter(material);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + " ≠ " + y);
test("les dix supports arrivent à la main avant la fermeture des doigts et restent immobiles jusqu’au retour", () => {
  assert.equal(tools.length, 10);
  assert.deepEqual(new Set(Object.keys(slot)), new Set(tools));
  for (const prop of tools) {
    const fixed = wheelAt(prop, 1.45);
    near(Math.sin(slot[prop] + fixed), Math.sin(dock));
    near(Math.cos(slot[prop] + fixed), Math.cos(dock));
    assert.ok(Math.abs(fixed) <= Math.PI);
    for (const age of [1.73, 1.907, 2.4, 3.54, 5.333, 5.614]) near(wheelAt(prop, age), fixed);
    for (const t of [0, duration]) near(wheelAt(prop, t), 0);
    for (const coin of [true, false]) {
      const grasp = trip(prop, 1.907, coin);
      for (const t of [1.907, duration - 1.907]) {
        const pose = trip(prop, t, coin);
        near(pose.lift, 0);
        near(pose.closed, 1);
        near(pose.frame, 1);
        near(pose.bodyX, grasp.bodyX);
        near(pose.bodyZ, grasp.bodyZ);
        near(pose.riseL, 0);
        near(pose.riseR, 0);
      }
      near(trip(prop, 1.716, coin).closed, 0);
      near(trip(prop, 2.92, coin).lift, 1);
      near(trip(prop, duration - 1.716, coin).closed, 0);
      for (const age of [0, duration]) {
        const home = trip(prop, age, coin);
        for (const k of [
          "bodyX",
          "bodyZ",
          "out",
          "follow",
          "stoop",
          "frame",
          "feet",
          "turn",
          "lead",
          "trail",
          "coin",
        ])
          near(home[k], 0);
      }
    }
  }
});
test("la pièce précède l’accessoire au salon et reste sur son support en partie", () => {
  for (const prop of props) {
    near(trip(prop, 0.931, true).coin, 1);
    near(trip(prop, 0.931, true).pick, 0);
    near(trip(prop, duration - 0.931, true).coin, 1);
    for (let f = 0; f <= 218; f++) {
      const g = trip(prop, f / 30, false);
      assert.equal(g.coin, 0);
      if (!material(prop)) {
        near(g.feet, 0);
        near(g.bodyX, 0);
        near(g.bounce, 0);
      }
    }
  }
});
test("changement en cours de prise, un seul objet à la fois et dernière demande prioritaire", () => {
  const show = visits();
  let c = show("tea", 1, 1 / 60);
  assert.ok(c.started && c.hasCoin);
  for (let i = 0; i < 204; i++) c = show("tea", 1, 1 / 60);
  assert.equal(c.hasCoin, false);
  c = show("katana", 2, 0.05);
  assert.equal(c.name, "tea");
  assert.ok(c.waiting);
  let parked = false;
  for (let f = 0; f < 180; f++) {
    c = show("kabuto", 3, 1 / 60);
    if (c.name === "tea" && c.age >= duration - 1.9) parked = true;
    if (c.started) break;
    assert.equal(c.name, "tea");
  }
  assert.ok(parked && c.started && !c.hasCoin);
  assert.equal(c.name, "kabuto");
  near(c.age, 0);
  // Cancel before he has even reached the second object.
  for (let f = 0; f < 31; f++) show("kabuto", 3, 0.02);
  for (let f = 0; f < 64; f++) {
    c = show("oni", 4, 0.02);
    if (c.started) break;
  }
  assert.ok(c.started && c.name === "oni" && !c.hasCoin);
});
test("le retour au kōban passe par son support et attend la fin d’un lancer", () => {
  const show = visits();
  let atRest = false,
    held = false,
    requested = false;
  for (let f = 0; f < 101; f++) {
    const c = show("clean", 1, 0.02);
    if (c.transfer > 0.91 && c.hasCoin) atRest = true;
    if (c.started) {
      assert.equal(c.hasCoin, false);
      assert.equal(c.name, "clean");
      requested = true;
    }
  }
  assert.ok(atRest && requested);
  for (let f = 0; f < 101; f++) {
    const c = show("coin", 2, 0.02);
    if (c.transfer > 0.91 && c.hasCoin) held = true;
    if (c.started) {
      assert.ok(held && c.hasCoin);
      break;
    }
  }
  assert.ok(held);
  for (let i = 0; i < 60; i++) assert.equal(show("tea", 3, 0.02).name, "coin");
  let next;
  for (let f = 0; f < 35; f++) {
    next = show("tea", 3, 0.02);
    if (next.started) break;
  }
  assert.ok(next.started && next.hasCoin);
});
test("la validation des mises laisse le temps de ranger avant les trappes", () => {
  for (const hz of [10, 24, 30, 60, 120]) {
    for (let i = 0; i <= 217; i++) {
      let clock = i / 30,
        elapsed = 0;
      while (clock < duration && elapsed <= 2.8) {
        clock = finishStep(clock, 1 / hz);
        elapsed += 1 / hz;
      }
      assert.ok(elapsed <= 2.8, "Départ à " + i / 30 + " s, " + hz + " Hz");
    }
  }
  const ep = { round: "tea", n: 1, theme: "Cuisine", question: "Quel est ce thé ?" };
  for (let i = 0; i < 200 && programme(ep)?.prop !== "tea"; i++) ep.round = "tea" + i;
  const plan = programme(ep);
  assert.equal(plan.prop, "tea");
  const advance = gestures(0.43);
  let t = 0;
  const step = (phase) =>
    advance((t += 0.025), { phase, quiet: false, talking: false, episode: ep, mood: 0 });
  for (let i = 0; i < (plan.delay + 3.1) * 40; i++) step("bet");
  assert.equal(step("suspense").prop, "tea");
  for (let i = 0; i < 101; i++) step("suspense");
  assert.equal(step("suspense").prop, undefined);
  assert.equal(step("answer").prop, undefined);
});
