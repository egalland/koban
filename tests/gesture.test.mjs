import test from "node:test";
import { strict as assert } from "node:assert";
import { gestures, spring, toss, sampledGesture } from "../lib/gesture.ts";
import { reading } from "../lib/lines.ts";

const rest = { phase: "welcome", talking: false, quiet: false, mood: 0 };
function play() {
  const simulate = gestures();
  let time = 0;
  simulate(time, rest);
  return (duration, state = {}) => {
    const goal = time + duration;
    let last;
    do {
      time = Math.min(goal, time + 1 / 60);
      last = simulate(time, { ...rest, ...state });
    } while (time < goal - 0.00001);
    return last;
  };
}

test("les mouvements secondaires dépendent du temps écoulé et reviennent au repos", () => {
  const simulate = (fps) => {
    const follow = spring(1.47, 0.53);
    assert.equal(follow(0, 0), 0);
    let result = 0;
    for (let i = 0; i < fps / 2; i++) result = follow(1, 1 / fps);
    assert.equal(follow(2, 0.01, true), 2);
    assert.equal(follow(0.8, 2), 0.8);
    return result;
  };
  assert.ok(Math.abs(simulate(24) - simulate(120)) < 1e-8);
});
test("la pièce quitte la main, tourne et revient dans les doigts", () => {
  const a = 0.374,
    b = 0.758;
  const start = toss(0),
    top = toss(a + b / 2);
  assert.equal(start.height, 0);
  assert.equal(start.open, 0);
  assert.ok(toss(0.21).wrist < 0);
  assert.ok(toss(a + 0.07).wrist > 0);
  assert.ok(top.height > 0.999);
  assert.ok(top.open > 0.999);
  assert.ok(Math.abs(top.turns - 0.5) < 1e-7);
  for (let i = 0; i < 50; i++) {
    const u = i / 100;
    assert.ok(Math.abs(toss(a + b * u).height - toss(a + b * (1 - u)).height) < 1e-8);
  }
  assert.ok(toss(a + b + 0.01).height === 0);
  assert.ok(toss(1.24).wrist < 0);
  assert.deepEqual(toss(2.1), start);
});
test("un clic déclenche un lancer en silence, la réduction des animations le neutralise", () => {
  const advance = play();
  assert.ok(advance(0.8, { tossId: 1 }).flight.height > 0.96);
  for (const key of ["roll", "point", "glance", "look", "lean"]) {
    const pose = advance(0.1, { tossId: 2, quiet: true, phase: "theme" });
    assert.equal(pose[key], 0);
    assert.equal(pose.flight.height, 0);
  }
  assert.equal(advance(0.7, { tossId: 2 }).flight.attention, 0);
  assert.ok(advance(0.8, { tossId: 3 }).flight.height > 0.96);
});
test("une pause entre les paroles ne déclenche pas de lancer automatique", () => {
  const advance = play();
  advance(2.09, { talking: true });
  assert.equal(advance(0.8).flight.height, 0);
  assert.ok(advance(1).flight.height > 0.95);
  const bet = play();
  bet(0.04, { phase: "bet", talking: true, acting: { act: "coin", energy: 0.4, progress: 0.1 } });
  assert.ok(bet(0.71, { phase: "bet" }).flight.height > 0.96);
  assert.equal(bet(0.6, { phase: "suspense" }).flight.height, 0);
});
test("Genzō montre les mises reçues et la solution une fois révélée, même en silence", () => {
  const advance = play();
  const phase = "bet";
  advance(0.25, { phase, piles: [0, 0, 0, 0] });
  const first = advance(0.5, { phase, piles: [0, 0, 0, 4] });
  assert.ok(first.aim > 0.98 && first.point > 0.98);
  advance(0.58, { phase, piles: [0, 0, 0, 4] });
  const second = advance(0.54, { phase, piles: [4, 0, 0, 4] });
  assert.ok(second.aim < 0.02 && second.point > 0.98);
  const reveal = advance(0.9, { phase: "answer", verdict: 1 / 3 });
  assert.ok(reveal.point > 0.98 && Math.abs(reveal.aim - 1 / 3) < 0.03);
  const gesture = advance(0.56, {
    phase: "answer",
    talking: true,
    acting: { act: "cough", energy: 0.8, progress: 0.4 },
  });
  assert.ok(gesture.point < 0.02);
});
test("le regard et la main suivent le même ordre de lecture, quelle que soit la solution", () => {
  for (const n of [2, 3, 4]) {
    const options = ["nord", "sud", "est", "ouest"].slice(0, n);
    const question = { phase: "think", question: "Dans quelle direction ?", options };
    const lines = reading(question, true);
    const choices = lines.filter((l) => l.act === "choice");
    assert.deepEqual(
      choices.map((l) => l.text),
      options,
    );
    assert.deepEqual(
      choices.map((l) => l.target),
      options.map((_, i) => i / (n - 1)),
    );
    for (let correct = 0; correct < n; correct++) {
      assert.deepEqual(reading({ ...question, correct }, false), lines);
      const result = reading(
        { ...question, correct, phase: "answer", round: "essai", won: 1, quip: "Bravo !", fact: "." },
        true,
      );
      assert.equal(result[0].target, correct / (n - 1));
    }
  }
  const themes = reading(
    { n: 1, phase: "theme", themes: ["Arts", "Japon"], quip: "Le choix est à toi." },
    false,
  );
  assert.deepEqual(
    themes.filter((l) => l.target !== undefined).map((l) => l.target),
    [0, 1],
  );
});

test("les mouvements du modèle choisissent les mêmes gestes sur l’écran sans WebGL", () => {
  const move = play();
  const frames = new Set();
  for (let i = 0; i < 42; i++) {
    const pose = move(1 / 24, { tossId: 1 });
    const frame = sampledGesture(pose, 0, false);
    if (frame !== undefined) frames.add(frame);
  }
  assert.deepEqual(
    [...frames],
    Array.from({ length: 20 }, (_, i) => i),
  );
  for (let j = 0; j < 4; j++) {
    const pose = move(0.56, {
      phase: "think",
      talking: true,
      acting: { act: "choice", target: j / 3, energy: 0.5, progress: 0.4 },
    });
    assert.deepEqual(
      [0, 5, 2].map((mouth) => sampledGesture(pose, mouth, true)),
      [20 + 3 * j, 21 + 3 * j, 22 + 3 * j],
    );
  }
  assert.equal(sampledGesture(move(0.04, { quiet: true }), 0, false), undefined);
});
