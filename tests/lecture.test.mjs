import test from "node:test";
import assert from "node:assert/strict";
import { questions } from "../lib/questions.ts";
import { programme, wagerScene, episodeOf, blocking, props, asideFor, continuing } from "../lib/interlude.ts";
import { readingTime, presentation, trip, slot, scoreTime, scrollFrame } from "../lib/stagecraft.ts";
import { gestures, sampledReading, readingMouths, readingPoses } from "../lib/gesture.ts";
import { empty, play, reveal, advance } from "../lib/game.ts";
const history = questions.find((q) => q.text.includes("prison parisienne"));
// Pick reproducible fixtures without requiring a particular hash function.
function findShow(theme, question, accept) {
  for (let i = 0; i < 2048; i++) {
    const e = { show: "partie-" + i, round: "tirage-" + i, n: 1, order: 1, theme, question };
    if (accept(programme(e)?.prop, wagerScene(e)?.prop)) return e;
  }
  assert.fail("scène introuvable pour " + theme);
}
const episode = findShow(history.theme, history.text, (a, b) => a === "scroll" && !b);
const food = findShow("Cuisine", "Quel est cet ingrédient ?", (a, b) => a === "fan" && b === "tea");
const cinema = findShow("Cinéma", "Quel est le titre de ce film ?", (a, b) => a === "clap" && !b);
const state = { phase: "think", talking: true, quiet: false, mood: 0, episode };
function player(e = episode) {
  const scene = { ...state, episode: e };
  const step = gestures(0.52);
  let t = 0;
  step(t, scene);
  return (duration, changes = {}) => {
    let m;
    const goal = t + duration;
    do {
      t = Math.min(t + 0.033, goal);
      m = step(t, { ...scene, ...changes });
    } while (t < goal - 1e-7);
    return m;
  };
}
test("les ouvertures varient dès la première question, sans aucun indice sur les réponses", () => {
  const questions1 = questions.filter((q) => q.level === 1);
  assert.ok(questions1.length >= 40);
  const seen = new Set(),
    pairs = new Set();
  const typical = { Cinéma: "clap", Sciences: "lens", Musique: "drum", Nature: "butterfly", Cuisine: "tea" };
  const counts = {},
    total = {};
  let pauses = 0,
    acts = 0;
  for (const q of questions1) {
    const first = new Set();
    for (let i = 0; i < 120; i++) {
      const e = {
        n: 1,
        order: 1,
        show: "partie-" + i,
        round: "salon-" + i,
        theme: q.theme,
        question: q.text,
      };
      const a = programme(e),
        b = wagerScene(e);
      const altered = {
        ...e,
        elapsed: 8.1,
        correct: i % 4,
        options: q.answers.slice().reverse(),
        piles: [i, 0, 50, 0],
        fact: q.fact,
      };
      assert.deepEqual(programme(altered), a);
      assert.deepEqual(wagerScene(altered), b);
      assert.deepEqual(asideFor(altered), asideFor(e));
      assert.deepEqual(asideFor(altered, "think"), asideFor(e, "think"));
      assert.ok(asideFor(e, "think").length + asideFor(e, "bet").length <= 1);
      const lead = a?.prop,
        extra = b?.prop;
      if (a) {
        assert.equal(a.phase, "think");
        assert.ok(a.delay < 0.8);
        assert.notEqual(lead, "tea");
        first.add(lead);
        seen.add(lead);
      }
      if (b) {
        assert.equal(b.phase, "bet");
        assert.notEqual(extra, lead);
        assert.notEqual(extra, "scroll");
        seen.add(extra);
        acts++;
      } else pauses++;
      assert.ok(lead || extra);
      assert.ok(lead !== "scroll" || extra !== "tea");
      pairs.add(lead + ">" + extra);
      if (q.theme === "Cinéma") assert.ok(lead === "clap" || extra === "clap");
      if (typical[q.theme]) {
        total[q.theme] = (total[q.theme] ?? 0) + 1;
        if (lead === typical[q.theme] || extra === typical[q.theme])
          counts[q.theme] = (counts[q.theme] ?? 0) + 1;
      }
    }
    assert.ok(first.size >= 2, q.theme + " / " + q.text);
  }
  for (const theme of Object.keys(typical)) assert.ok(counts[theme] > 0.57 * total[theme], theme);
  assert.deepEqual(seen, new Set(props));
  assert.ok(pairs.size > 50);
  assert.ok(pauses > 500 && acts > 500);
});
test("la manche précédente et les deux dernières pauses thé laissent de la place à d’autres accessoires", () => {
  const prior = { ...empty(), ...food, history: [{ acts: ["tea"] }, { acts: ["fan", "drum"] }] };
  const e = episodeOf(prior);
  assert.deepEqual(e.recent, ["fan", "drum"]);
  assert.equal(e.hadTea, true);
  for (let i = 0; i < 160; i++) {
    const trial = { ...e, round: "carte" + i };
    assert.notEqual(programme(trial)?.prop, "fan");
    assert.notEqual(wagerScene(trial)?.prop, "tea");
    assert.ok(!e.recent.includes(wagerScene(trial)?.prop));
  }
  prior.history.push({ n: 4, theme: "Histoire", saved: 48, skip: true });
  assert.equal(episodeOf(prior).hadTea, false);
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
      if (i < 10) continue;
      assert.ok(route.lift > 0.99 && route.closed === 1 && route.frame < 0.15);
      assert.equal(blocking(route.age).play, 1);
      const frame = sampledReading(m, talking ? 3 : 0, talking);
      assert.ok(frame >= 0 && frame < 24);
      if (i === 93) assert.ok(presentation(m.reading, route.age, 0).active > 0.97);
    }
    assert.equal(tick(2.4).prop, undefined);
    assert.equal(tick(0.6, { phase: "bet" }).prop, undefined);
    assert.equal(tick(8.1, { phase: "bet" }).prop, undefined);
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
test("le vote ne révèle aucun accessoire, le présentateur prend celui du sujet retenu", () => {
  const move = gestures(0.3);
  const theme = { ...state, phase: "theme", episode: { ...episode, theme: "", question: "" } };
  assert.equal(programme(theme.episode), undefined);
  assert.equal(wagerScene(theme.episode), undefined);
  for (let i = 0; i < 80; i++) assert.equal(move(i * 0.1, theme).prop, undefined);
  const start = move(8, state);
  assert.equal(start.prop, "scroll");
  assert.equal(start.unroll, 0);
  const open = move(8.98, state);
  assert.equal(open.unroll, 1);
  assert.ok(trip(open.prop, open.age, false).closed === 1);
  const bet = { ...state, phase: "bet", episode: { ...episode, readFor: 1.04 } };
  assert.equal(move(9.04, bet).addressing, true);
  const held = move(9.56, bet);
  assert.equal(held.scan, 1);
  assert.equal(held.prop, "scroll");
  assert.ok(trip(held.prop, held.age, false).frame < 0.12);
  move(9.88, { ...state, phase: "suspense" });
  assert.equal(move(10.98, { ...state, phase: "suspense" }).addressing, false);
  const cine = player(cinema),
    { delay } = programme(cinema);
  assert.equal(cine(0.08).prop, undefined);
  let sample = cine(delay + 1.12);
  assert.equal(sample.prop, "clap");
  const base = trip(sample.prop, sample.age, false).wheel.rotation;
  sample = cine(0.81);
  assert.notEqual(trip(sample.prop, sample.age, false).wheel.rotation, base);
});
test("le clap finit sa course après un départ rapide, même en rejoignant le salon au milieu du geste", () => {
  const g = {
    ...empty(),
    ...cinema,
    phase: "think",
    since: 400,
    until: 12400,
    options: ["a", "b", "c", "d"],
    correct: 1,
    piles: [0, 0, 0, 0],
  };
  const p = { id: "hana", name: "Hana", color: 0 };
  const call = (action, t) => assert.equal(play(g, [p], p, { action, round: g.round }, t), undefined);
  const before = gestures(0.11);
  const here = (t) => ({ ...state, phase: g.phase, episode: episodeOf(reveal(g, t), t) });
  const first = before(0.4, here(400));
  assert.equal(first.prop, undefined);
  before(1.47, here(1470));
  call("ready", 1500);
  assert.equal(g.readFor, 1.1);
  assert.deepEqual(continuing(here(1500).episode), programme(cinema));
  assert.equal(g.until, 46500);
  before(1.5, here(1500));
  call("bonus", 1750);
  assert.equal(g.until, 56500);
  const delay = programme(cinema).delay;
  for (let i = 0; i <= 150; i++) {
    const t = 1.5 + i * 0.08;
    const frame = here(1000 * t);
    const m = before(t, frame);
    const joined = gestures(0.79)(52, frame);
    assert.equal(joined.prop, m.prop);
    if (m.prop) {
      assert.ok(Math.abs(joined.age - m.age) < 1e-6);
      if (t >= 0.4 + delay + 4.38 && t <= 0.4 + delay + 4.78)
        assert.ok(presentation(m.reading, trip(m.prop, m.age, false).age, 0).slate > 0.93);
    }
    if (t > 1.5 && t < 9) assert.equal(m.prop, "clap");
    if (t > 12.85) assert.equal(m.prop, undefined);
  }
  advance(g, [p], 60000);
  assert.deepEqual(g.history[0].acts, ["clap"]);
});
test("la prise du papier suit le cylindre du bas pendant tout le déroulé", () => {
  for (let i = 0; i < 130; i++) {
    const p = scrollFrame(i / 130, i / 130, i * 0.03);
    assert.ok(Math.abs(Math.hypot(p.gripX - p.centre, p.gripY - p.top + p.height) - 0.589 * p.width) < 1e-6);
    assert.ok(Math.abs(p.gripZ - p.bottom - 0.039) < 1e-6);
  }
});
test("le thé attend les mises et Genzō ne boit pas en parlant", () => {
  const movement = player(food);
  const drink = { episode: food, phase: "bet", talking: false };
  const delay = wagerScene(food).delay;
  const before = movement(10.3, { episode: food, talking: true });
  assert.notEqual(before.prop, "tea");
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
  const tick = player(food),
    beta = { phase: "bet", talking: false, episode: food };
  tick(12);
  const delay = wagerScene(food).delay;
  assert.equal(tick(1.1, beta).prop, undefined);
  assert.equal(tick(delay + 4.4, beta).prop, "tea");
  assert.equal(tick(0.4, beta).sip, 1);
  assert.equal(tick(9, beta).prop, undefined);
  assert.equal(tick(10, { ...beta, piles: [1, 0, 0] }).prop, undefined);
  const late = gestures()(46, { ...state, ...beta, episode: { ...food, elapsed: 24 } });
  assert.equal(late.prop, undefined);
  const reset = gestures();
  reset(1, { ...state, ...beta });
  assert.equal(reset(37, { ...state, ...beta }).prop, undefined);
});
test("la validation à tout instant de la lecture rend les mains libres avant le verdict", () => {
  for (const subject of [episode, cinema, food])
    for (const instant of [
      0.23, 0.7, 1.43, 2.1, 2.87, 3.18, 3.8, 4.5, 5.5, 7.23, 9.25, 10, 11.9, 12.5, 13.2, 14.4,
    ]) {
      const tick = player(subject);
      tick(instant);
      tick(0.045, { phase: "bet", episode: { ...subject, readFor: instant } });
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

test("le clap peut ponctuer les mises et arrive toujours pendant une finale cinéma", () => {
  const alternative = findShow(
    "Cinéma",
    "Comment tourne-t-on un film ?",
    (a, b) => a !== "clap" && b === "clap",
  );
  assert.notEqual(programme(alternative).prop, "clap");
  const tick = player(alternative);
  tick(12);
  const bet = { phase: "bet", episode: { ...alternative, readFor: 12 }, talking: false };
  const cue = tick(wagerScene(alternative).delay + 4.62, bet);
  assert.equal(cue.prop, "clap");
  assert.ok(presentation(cue.reading, trip(cue.prop, cue.age, false).age, 0).slate > 0.94);
  assert.equal(tick(8.7, bet).prop, undefined);
  for (let i = 0; i < 96; i++) {
    const final = { ...alternative, n: 8, show: "film" + i };
    assert.equal(programme(final).prop, "clap");
    assert.equal(wagerScene(final), undefined);
  }
});
