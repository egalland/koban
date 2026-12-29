import test from "node:test";
import assert from "node:assert/strict";
import { gestures } from "../lib/gesture.ts";
import { moustacheBeat, wagerScene, programme } from "../lib/interlude.ts";
import { twirl } from "../app/scene/moustache.ts";

test("les doigts pincent la pointe puis continuent leur course pendant son rebond", () => {
  const cue = twirl();
  for (const t of [1.08, 1.25, 1.5, 1.88, 1.96]) {
    const { grip, tug, weight, touch } = cue(t);
    assert.equal(weight, 1);
    assert.equal(touch, 1);
    assert.ok(Math.abs(grip.x - tug.x - 0.86) < 1e-6);
    assert.ok(Math.abs(grip.y - tug.y + 0.084) < 1e-6);
    assert.ok(Math.abs(grip.z - tug.z + 0.124) < 1e-6);
  }
  assert.ok(cue(1.95).tug.x > 0.4);
  const loose = cue(2.14);
  assert.equal(loose.touch, 0);
  assert.ok(loose.grip.x > 1.3 && loose.tug.x < 0 && loose.smile > 0);
  assert.ok(cue(2.28).tug.x > 0);
  assert.ok(cue(3.13).tug.length() === 0);
  assert.equal(cue(3.13).weight, 0);
});

const stage = { phase: "welcome", quiet: false, talking: false, mood: 0 };
function show(seed, state, fps, seconds) {
  const play = gestures(seed);
  const times = [];
  for (let frame = 0; frame < seconds * fps; frame++) {
    const t = frame / fps;
    const run = play(t, state);
    if (run.twirlAge === undefined) continue;
    assert.equal(run.prop, undefined);
    assert.equal(run.flight.height, 0);
    times.push(t);
  }
  return times;
}

test("un moment de détente entre le lancer et la table, sans couper une phrase", () => {
  const times = show(0.83, stage, 30, 12);
  assert.ok(times[0] > 4 && times.at(-1) < 7.5 && times.length >= 90);
  for (const extra of [{ talking: true }, { quiet: true }, { phase: "theme" }, { phase: "answer" }])
    assert.deepEqual(show(0.83, { ...stage, ...extra }, 30, 12), []);
});

test("l’occasion vient du salon, jamais durant la lecture, le geste de barbe ou la finale", () => {
  let count = 0;
  let sample;
  for (let i = 0; i < 100; i++) {
    const episode = { round: "t" + i, show: "s", theme: "Histoire", question: "Quelle date ?", n: 1 };
    const plan = wagerScene(episode);
    if (!Number.isFinite(moustacheBeat(episode, plan))) continue;
    assert.notEqual(programme(episode)?.prop, "beard");
    assert.notEqual(plan?.prop, "beard");
    count++;
    if (!plan) sample = episode;
  }
  assert.ok(sample && count > 5 && count < 55);
  const bet = { ...stage, phase: "bet", episode: sample };
  const a = show(0.2, bet, 24, 15);
  const b = show(0.9, bet, 60, 15);
  assert.ok(a.length > 65 && Math.abs(a[0] - b[0]) < 0.05);
  assert.deepEqual(show(0.5, { ...bet, phase: "think" }, 24, 12), []);
  assert.deepEqual(show(0.5, { ...bet, episode: { ...sample, n: 8 } }, 24, 15), []);
  assert.deepEqual(show(0.5, { ...bet, carrying: () => [{ x: 0.5, y: 0.2, amount: 0.4, seat: 0 }] }, 24, 15), []);
});
