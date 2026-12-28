import test from "node:test";
import assert from "node:assert/strict";
import { questions } from "../lib/questions.ts";
import { programme, wagerScene, episodeOf, blocking, openingBets } from "../lib/interlude.ts";
import {
  readingTime,
  presentation,
  material,
  trip,
  slot,
  scoreTime,
  scrollFrame,
} from "../lib/stagecraft.ts";
import { gestures, sampledReading, readingMouths, readingPoses } from "../lib/gesture.ts";
import { empty } from "../lib/game.ts";
const history = questions.find((q) => q.text.includes("prison parisienne"));
const episode = {
  round: "bastille",
  show: "paris",
  theme: history.theme,
  question: history.text,
  n: 1,
  order: 1,
};
const state = { phase: "think", talking: true, quiet: false, mood: 0, episode };
function player() {
  const step = gestures(0.52);
  let t = 0;
  step(t, state);
  return (duration, changes = {}) => {
    let m;
    const goal = t + duration;
    do {
      t = Math.min(t + 0.033, goal);
      m = step(t, { ...state, ...changes });
    } while (t < goal - 1e-7);
    return m;
  };
}
test("chaque ouverture du quiz sort un vrai objet, sans consulter les réponses", () => {
  const questions1 = questions.filter((q) => q.level === 1);
  assert.ok(questions1.length >= 40);
  const seen = new Set();
  for (const q of questions1) {
    const sample = { ...episode, theme: q.theme, question: q.text };
    const plan = programme(sample);
    seen.add(plan.prop);
    assert.ok(material(plan.prop));
    assert.equal(plan.phase, "think");
    assert.ok(plan.delay < 0.5);
    for (let i = 0; i < 64; i++) {
      assert.deepEqual(
        programme({
          ...sample,
          round: "solo-" + i,
          show: "salon-" + i,
          options: q.answers,
          correct: i % 4,
          piles: [0, i, 0, 0],
        }),
        plan,
      );
    }
    assert.equal(openingBets(sample, 1, true).length, 1);
  }
  assert.deepEqual([...seen], ["scroll"]);
});
test("la Bastille, trois secondes de réflexion, le parchemin reste déployé pendant la dernière proposition", () => {
  for (const talking of [true, false]) {
    const tick = player();
    for (let i = 1; i <= 96; i++) {
      const m = tick(0.1, {
        talking,
        acting: talking
          ? { act: i < 41 ? "question" : "choice", target: i / 116, progress: i / 41, energy: 0.5 }
          : undefined,
      });
      assert.equal(m.prop, "scroll");
      if (talking && i < 41) assert.equal(m.scan, i / 41);
      if (i > 50) assert.equal(m.scan, 1);
      const route = trip(m.prop, m.age, false);
      if (i < 5) continue;
      assert.ok(route.lift > 0.99 && route.closed === 1 && route.frame < 0.15);
      assert.equal(blocking(route.age).play, 1);
      const frame = sampledReading(m, talking ? 3 : 0, talking);
      assert.ok(frame >= 0 && frame < 24);
      if (i === 93) assert.ok(presentation(m.reading, route.age, 0).active > 0.97);
    }
    assert.equal(tick(2.4).prop, undefined);
    assert.equal(tick(0.6, { phase: "bet" }).prop, undefined);
    assert.equal(tick(3.9, { phase: "bet" }).prop, "tea");
    assert.equal(tick(3.9, { phase: "bet" }).prop, "tea");
  }
});
test("un joueur qui revient en cours de lecture retrouve l’objet au bon moment", () => {
  const board = { ...empty(), ...episode, since: 200, phase: "think" };
  const e = episodeOf(board, 9500);
  const step = gestures();
  const late = step(30, { ...state, episode: e });
  assert.equal(late.prop, "scroll");
  assert.ok(Math.abs(late.age - readingTime(3.84 + 9.3 * 0.82 + 0.59 * (9.3 - 9.08))) < 0.001);
  const second = gestures();
  second(0, state);
  second(0.35, state);
  const resume = second(9.3, { ...state, episode: e });
  assert.equal(resume.prop, "scroll");
  assert.ok(Math.abs(late.age - resume.age) < 0.001);
});
test("la préparation fait tourner la table pendant les thèmes, la lecture démarre page en main", () => {
  const move = gestures(0.3);
  const theme = { ...state, phase: "theme", episode: { ...episode, theme: "", question: "" } };
  let m;
  let rotation;
  for (let i = 0; i < 80; i++) {
    m = move(0.1 * i, theme);
    assert.equal(m.prop, "scroll");
    const route = trip(m.prop, m.age, false);
    if (i === 12) rotation = route.wheel.rotation;
    if (i === 22) assert.notEqual(route.wheel.rotation, rotation);
  }
  assert.equal(m.unroll, 0);
  assert.equal(move(8, state).age, m.age);
  assert.equal(move(8.57, state).unroll, 1);
  const bet = { ...state, phase: "bet" };
  assert.equal(move(8.64, bet).addressing, true);
  const start = move(9.16, bet);
  assert.equal(start.scan, 1);
  assert.equal(start.prop, "scroll");
  assert.ok(trip(start.prop, start.age, false).frame < 0.12);
  move(9.88, { ...state, phase: "suspense" });
  assert.equal(move(10.98, { ...state, phase: "suspense" }).addressing, false);
  assert.ok(trip(m.prop, m.age, false).closed === 1);
});
test("la prise du papier suit le cylindre du bas pendant tout le déroulé", () => {
  for (let i = 0; i < 130; i++) {
    const p = scrollFrame(i / 130, i / 130, i * 0.03);
    assert.ok(Math.abs(Math.hypot(p.gripX - p.centre, p.gripY - p.top + p.height) - 0.589 * p.width) < 1e-6);
    assert.ok(Math.abs(p.gripZ - p.bottom - 0.039) < 1e-6);
  }
});
test("le thé attend les mises et Genzō ne boit pas en parlant", () => {
  const food = { ...episode, round: "diner", theme: "Cuisine", question: "Quel est cet ingrédient ?" };
  const movement = player();
  const drink = { episode: food, phase: "bet", talking: false };
  const delay = wagerScene(food).delay;
  const before = movement(10.3, { episode: food, talking: true });
  assert.equal(before.prop, "scroll");
  assert.equal(before.sip, 0);
  movement(1.7, { episode: food });
  const cup = movement(delay + 5.1, { ...drink, talking: true });
  assert.equal(cup.prop, "tea");
  assert.equal(cup.sip, 0);
  assert.ok(movement(0.84, drink).sip > 0.9);
  assert.equal(movement(0.3, { ...drink, talking: true }).sip, 0);
  assert.equal(movement(8, drink).prop, undefined);
});
test("une gorgée spontanée, jamais de redémarrage après une mise ou une reconnexion tardive", () => {
  const tick = player(),
    beta = { phase: "bet", talking: false };
  tick(12);
  const delay = wagerScene(episode).delay;
  assert.equal(tick(1.1, beta).prop, undefined);
  assert.equal(tick(delay + 4.4, beta).prop, "tea");
  assert.equal(tick(0.4, beta).sip, 1);
  assert.equal(tick(9, beta).prop, undefined);
  assert.equal(tick(10, { ...beta, piles: [1, 0, 0] }).prop, undefined);
  const late = gestures()(46, { ...state, ...beta, episode: { ...episode, elapsed: 24 } });
  assert.equal(late.prop, undefined);
  const reset = gestures();
  reset(1, { ...state, ...beta });
  assert.equal(reset(37, { ...state, ...beta }).prop, undefined);
});
test("la validation à tout instant de la lecture rend les mains libres avant le verdict", () => {
  for (const instant of [
    0.23, 0.7, 1.43, 2.1, 2.87, 3.18, 3.8, 4.5, 5.5, 7.23, 9.25, 10, 11.9, 12.5, 13.2, 14.4,
  ]) {
    const tick = player();
    tick(instant);
    tick(0.045, { phase: "bet" });
    assert.equal(tick(2.73, { phase: "suspense" }).prop, undefined, "validation à " + instant);
    assert.equal(tick(0.34, { phase: "answer" }).prop, undefined);
  }
});
test("la réduction des animations présente l’objet sans rotation ni changement de plan", () => {
  const tick = player();
  const a = tick(1, { quiet: true }),
    b = tick(8.7, { quiet: true });
  assert.equal(a.prop, "scroll");
  assert.equal(a.age, b.age);
  assert.equal(sampledReading(a, 0, false), sampledReading(b, 0, false));
  assert.equal(tick(1, { phase: "bet", quiet: true }).prop, undefined);
});
test("la lecture progresse toujours vers la dépose et utilise les 24 poses par objet", () => {
  for (let i = 1; i < 1580; i++) {
    const t = i / 100,
      step = readingTime(t) - readingTime(t - 0.01);
    assert.ok(step > 0.0018 && step < 0.012401);
  }
  for (const prop of Object.keys(slot)) {
    const index = new Set();
    for (const reading of [...readingPoses, ...readingMouths]) {
      const age = readingTime(reading);
      const sip = presentation(
        reading,
        scoreTime(age, prop),
        reading === 10.38 ? 1 : reading === 9.49 || reading === 11.27 ? 0.32 : 0,
      ).sip;
      for (const mouth of [0, 2, 5]) index.add(sampledReading({ reading, prop, age, sip }, mouth, !!mouth));
    }
    assert.deepEqual(
      [...index].sort((a, b) => a - b),
      Array.from({ length: 24 }, (_, i) => i),
    );
  }
});
