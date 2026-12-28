import test from "node:test";
import assert from "node:assert/strict";
import { questions } from "../lib/questions.ts";
import { programme, episodeOf, blocking, openingBets } from "../lib/interlude.ts";
import { readingTime, presentation, material, trip, slot, scoreTime } from "../lib/stagecraft.ts";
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
  assert.deepEqual([...seen].sort(), Object.keys(slot).sort());
});
test("la Bastille, trois secondes de réflexion, le parchemin reste déployé pendant la dernière proposition", () => {
  for (const talking of [true, false]) {
    const tick = player();
    let rotation;
    for (let i = 1; i <= 116; i++) {
      const m = tick(0.1, {
        talking,
        acting: talking
          ? { act: i < 41 ? "question" : "choice", target: i / 116, progress: (i % 10) / 10, energy: 0.5 }
          : undefined,
      });
      if (i < 4) continue;
      assert.equal(m.prop, "scroll");
      const route = trip(m.prop, m.age, false);
      if (i === 18) rotation = route.wheel.rotation;
      if (i === 28) assert.notEqual(route.wheel.rotation, rotation);
      if (i < 42) continue;
      assert.ok(route.lift > 0.99 && route.closed === 1 && route.frame < 0.15);
      assert.equal(blocking(route.age).play, 1);
      const frame = sampledReading(m, talking ? 3 : 0, talking);
      assert.ok(frame >= 0 && frame < 24);
      if (i === 93) assert.ok(presentation(m.reading, route.age, 0).show > 0.97);
    }
    assert.equal(tick(0.6, { phase: "bet" }).prop, "scroll");
    assert.equal(tick(3.9, { phase: "bet" }).prop, undefined);
    assert.equal(tick(3.9, { phase: "bet" }).prop, undefined);
  }
});
test("un joueur qui revient en cours de lecture retrouve l’objet au bon moment", () => {
  const board = { ...empty(), ...episode, since: 200, phase: "think" };
  const e = episodeOf(board, 9500);
  const step = gestures();
  const late = step(30, { ...state, episode: e });
  assert.equal(late.prop, "scroll");
  assert.ok(Math.abs(late.age - readingTime(9.3 - programme(e).delay)) < 0.001);
  const second = gestures();
  second(0, state);
  second(0.35, state);
  const resume = second(9.3, { ...state, episode: e });
  assert.equal(resume.prop, "scroll");
  assert.ok(Math.abs(late.age - resume.age) < 0.001);
});
test("la gorgée d’ouverture attend un silence, même si les options sont longues", () => {
  const food = { ...episode, round: "diner", theme: "Cuisine", question: "Quel est cet ingrédient ?" };
  const tea = player();
  const talking = { episode: food, talking: true };
  const cup = tea(10.3, talking);
  assert.equal(cup.prop, "tea");
  assert.equal(cup.sip, 0);
  assert.ok(tea(0.6, { ...talking, talking: false }).sip > 0.76);
  assert.equal(tea(0.8, { ...talking, talking: false }).sip, 0);
  assert.equal(player()(11, talking).sip, 0);
});
test("la commande locale fonctionne une fois par clic, même sur une question sans scène", () => {
  for (const order of [1, 2]) {
    const tick = player();
    const round = { episode: { ...episode, order, n: order } };
    const first = tick(9.25, round);
    assert.equal(first.prop, order === 1 ? "scroll" : undefined);
    const beta = { ...round, phase: "bet", talking: false };
    tick(9, beta);
    const click = { ...beta, repeatId: 1 };
    assert.equal(tick(0.1, click).prop, "scroll");
    assert.equal(tick(9, click).prop, "scroll");
    assert.equal(tick(8, click).prop, undefined);
    assert.equal(tick(8, click).prop, undefined);
    assert.equal(tick(0.1, { ...click, repeatId: 2 }).prop, "scroll");
    assert.equal(tick(2.78, { ...click, phase: "suspense", repeatId: 3 }).prop, undefined);
    assert.equal(tick(0.1, { ...click, phase: "end", repeatId: 3 }).prop, undefined);
  }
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
      const sip = presentation(reading, scoreTime(age, prop), 1).sip;
      for (const mouth of [0, 2, 5]) index.add(sampledReading({ reading, prop, age, sip }, mouth, !!mouth));
    }
    assert.deepEqual(
      [...index].sort((a, b) => a - b),
      Array.from({ length: 24 }, (_, i) => i),
    );
  }
});
