import test from "node:test";
import assert from "node:assert/strict";
import { props, wagerScene } from "../lib/interlude.ts";
import { gestures } from "../lib/gesture.ts";
import { visits } from "../lib/visits.ts";
import {
  trip,
  slateFrame,
  slateHinge,
  presentation,
  readingTime,
  elapsedAt,
  scoreTime,
  material,
  slot,
  dock,
  wheelAt,
  finishStep,
  carousel,
  startPush,
  endPush,
  stopWheel,
  span,
  pickupAt,
  turnBeat,
  wheelStroke,
  nearestTurn,
} from "../lib/stagecraft.ts";
const tools = props.filter(material);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + " ≠ " + y);
test("les dix supports arrivent à la main avant la fermeture des doigts et restent immobiles jusqu’au retour", () => {
  assert.equal(tools.length, 10);
  assert.deepEqual(new Set(Object.keys(slot)), new Set(tools));
  for (const prop of tools) {
    const last = span(prop);
    const fixed = wheelAt(prop, stopWheel);
    near(Math.sin(slot[prop] + fixed), Math.sin(dock));
    near(Math.cos(slot[prop] + fixed), Math.cos(dock));
    assert.ok(Math.abs(fixed) <= Math.PI);
    for (const age of [3.18, pickupAt, 4.24, 5.333, 7.63, 8.42, last]) near(wheelAt(prop, age), fixed);
    for (const t of [0, 1.43, startPush]) near(wheelAt(prop, t), 0);
    for (const coin of [true, false]) {
      const grasp = trip(prop, pickupAt, coin);
      for (const t of [pickupAt, last - 1.907]) {
        const pose = trip(prop, t, coin);
        near(pose.lift, 0);
        near(pose.closed, 1);
        near(pose.frame, 1);
        near(pose.bodyX, grasp.bodyX);
        near(pose.bodyZ, grasp.bodyZ);
        near(pose.riseL, 0);
        near(pose.riseR, 0);
      }
      near(trip(prop, turnBeat + 1.716, coin).closed, 0);
      near(trip(prop, elapsedAt(2.92, prop), coin).lift, 1);
      near(trip(prop, last - 1.716, coin).closed, 0);
      for (const age of [0, last]) {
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
    near(trip(prop, span(prop) - 0.931, true).coin, 1);
    for (let f = 0; f <= span(prop) * 30; f++) {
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
  for (let i = 0; i < Math.ceil(pickupAt * 60); i++) c = show("tea", 1, 1 / 60);
  assert.equal(c.hasCoin, false);
  c = show("katana", 2, 0.05);
  assert.equal(c.name, "tea");
  assert.ok(c.waiting);
  let parked = false;
  for (let f = 0; f < 180; f++) {
    c = show("kabuto", 3, 1 / 60);
    if (c.name === "tea" && c.age >= span("tea") - 1.9) parked = true;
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
    for (const prop of ["beard", "tea"])
      for (let i = 0; i < span(prop) * 30; i++) {
        let clock = i / 30,
          elapsed = 0;
        while (clock < span(prop) && elapsed <= 2.8) {
          clock = finishStep(clock, 1 / hz, prop);
          elapsed += 1 / hz;
        }
        assert.ok(elapsed <= 2.8, "Départ à " + i / 30 + " s, " + hz + " Hz");
      }
  }
  const ep = { round: "tea", n: 1, theme: "Cuisine", question: "Quel est ce thé ?" };
  const plan = wagerScene(ep);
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

test("la main entraîne le même point du cercle, la rotation s’achève sans dérapage ni retour automatique", () => {
  for (const a of tools)
    for (const b of tools) {
      const turn = carousel();
      const parked = turn(a, span(a), false).wheel.rotation;
      const delta = nearestTurn(b, parked);
      near(turn(undefined, 0, false).wheel.rotation, parked);
      const stroke = (t) => wheelStroke(b, t, parked);
      const start = stroke(startPush);
      const arc = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      for (let n = 0; n < 40; n++) {
        const t = startPush + ((endPush - startPush) * n) / 39;
        const hand = stroke(t);
        near(arc(start.rotation, hand.rotation), hand.angle - start.angle);
        near(hand.contact, a === b ? 0 : 1);
      }
      let prev = 0;
      for (let n = 0; n <= 420; n++) {
        const now = turn(b, n / 100, false).wheel.rotation;
        const progress = Math.abs(arc(parked, now));
        assert.ok(progress + 1e-8 >= prev && progress < Math.abs(delta) + 1e-8);
        prev = progress;
      }
      near(prev, Math.abs(delta));
      const held = turn(b, span(b), false).wheel.rotation;
      near(turn("beard", 3.9, false).wheel.rotation, held);
      near(turn(undefined, 0, true).wheel.rotation, held);
    }
});
test("la vitesse est continue quand les doigts quittent le rebord", () => {
  const dt = 1e-6;
  for (const p of tools) {
    const f = (t) => wheelAt(p, t);
    for (const t of [startPush, endPush, stopWheel]) {
      assert.ok(Math.abs((f(t + dt) - 2 * f(t) + f(t - dt)) / dt) < 0.0001);
    }
  }
});

test("les images de secours utilisent le même temps que les gestes en 3D", () => {
  for (const prop of props)
    for (let f = 0; f <= 217; f++) near(scoreTime(elapsedAt(f / 30, prop), prop), f / 30);
});

test("le poignet accompagne la baguette du clap pendant ses deux frappes et leur rebond", () => {
  const snap = (sec) => slateFrame(0, presentation(sec, scoreTime(readingTime(sec), "clap"), 0).slate);
  for (const time of [5.43, 8.92]) {
    assert.ok(snap(time - 0.5).angle > 0.63);
    near(snap(time).angle, 0);
    assert.ok(snap(time + 0.09).angle > 0.1);
    near(snap(time + 0.32).angle, 0);
  }
  for (let i = 0; i < 1200; i++) {
    for (const pose of [snap(i * 0.01), slateFrame(i * 0.01 - 0.5)]) {
      const x = pose.gripX - (0.434 + slateHinge.x),
        y = pose.gripY - (0.278 + slateHinge.y);
      // Transform back to the local frame of the lever. No sliding fingers.
      near(x * Math.cos(pose.angle) + y * Math.sin(pose.angle), 0.91);
      near(y * Math.cos(pose.angle) - x * Math.sin(pose.angle), slateHinge.halfHeight);
      near(pose.gripZ, 0.009);
    }
  }
});
