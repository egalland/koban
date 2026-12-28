import { span } from "../lib/stagecraft.ts";
import test from "node:test";
import { strict as assert } from "node:assert";
import { gestures, spring, toss, sampledGesture } from "../lib/gesture.ts";
import {
  programme,
  wagerScene,
  props,
  asideFor,
  subject,
  blocking,
  duration,
  episodeOf,
} from "../lib/interlude.ts";
import { empty, play } from "../lib/game.ts";
import { reading, mise } from "../lib/lines.ts";

const rest = { phase: "welcome", talking: false, quiet: false, mood: 0 };
function simulateStage() {
  const simulate = gestures(0.01);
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
  const advance = simulateStage();
  assert.ok(advance(0.8, { tossId: 1 }).flight.height > 0.96);
  for (const key of ["roll", "glance", "look", "lean"]) {
    const pose = advance(0.1, { tossId: 2, quiet: true, phase: "theme" });
    assert.equal(pose[key], 0);
    assert.equal(pose.flight.height, 0);
    assert.equal(pose.prop, undefined);
  }
  assert.equal(advance(0.7, { tossId: 2 }).flight.attention, 0);
  assert.ok(advance(0.8, { tossId: 3 }).flight.height > 0.96);
});
test("une pause entre les paroles ne déclenche pas de lancer automatique", () => {
  const advance = simulateStage();
  advance(2.09, { talking: true });
  assert.equal(advance(0.8).flight.height, 0);
  assert.ok(advance(1).flight.height > 0.95);
  const bet = simulateStage();
  bet(0.04, { phase: "bet", talking: true, acting: { act: "coin", energy: 0.4, progress: 0.1 } });
  assert.equal(bet(0.71, { phase: "bet" }).flight.height, 0);
  assert.equal(bet(0.6, { phase: "suspense" }).flight.height, 0);
});
test("les mouvements d’or attirent parfois son regard. Aucune case ne déclenche de bras tendu", () => {
  const advance = simulateStage();
  const phase = "bet";
  advance(0.25, { phase, piles: [0, 0, 0, 0] });
  const first = advance(0.5, { phase, piles: [0, 0, 0, 4] });
  assert.ok(first.aim > 0.98 && first.look > 0.69);
  assert.equal(first.point, undefined);
  const second = advance(0.54, { phase, piles: [4, 0, 0, 4] });
  assert.ok(second.aim > 0.98);
  const still = advance(1.09, { phase, piles: [4, 0, 0, 4] });
  assert.ok(still.look < 0.15);
  const reveal = advance(0.9, { phase: "answer", verdict: 1 / 3 });
  assert.ok(reveal.look > 0.69 && Math.abs(reveal.aim - 1 / 3) < 0.03);
  const gesture = advance(0.56, {
    phase: "answer",
    talking: true,
    acting: { act: "cough", energy: 0.8, progress: 0.4 },
  });
  assert.ok(gesture.look < 0.02);
});
test("le regard suit la lecture, quelle que soit la solution", () => {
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
  const move = simulateStage();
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
    assert.ok(Math.abs(pose.aim - j / 3) < 0.04);
    assert.equal(sampledGesture(pose, 2, true), undefined);
  }
  assert.equal(sampledGesture(move(0.04, { quiet: true }), 0, false), undefined);
});

test("Genzō peut poser la pièce, enchaîner les douze saynètes et la reprendre avant le lancer", () => {
  const move = simulateStage(),
    seen = new Set(),
    tiles = new Set();
  for (let i = 1; i <= props.length; i++) {
    const cue = { sketchId: i };
    const pose = move(0.09, cue);
    assert.ok(pose.prop);
    seen.add(pose.prop);
    for (let j = 0; j < Math.ceil((span(pose.prop) - 0.05) * 30); j++) {
      const scene = move(1 / 30, cue);
      assert.equal(scene.flight.height, 0);
      for (const lip of [0, 2, 5]) {
        const tile = sampledGesture(scene, lip, !!lip);
        if (tile !== undefined) tiles.add(tile);
      }
    }
    const rest = move(0.056, cue);
    assert.equal(rest.prop, undefined);
  }
  assert.deepEqual(seen, new Set(props));
  assert.ok(tiles.size >= 14 * props.length);
  assert.ok([...tiles].every((n) => n >= 22 && n < 32 + 14 * props.length));
  assert.ok(move(0.802, { sketchId: props.length, tossId: 1 }).flight.height > 0.9);
});
test("la pièce est calée avant de relâcher les doigts et tenue de nouveau avant le retrait du socle", () => {
  for (let i = 0; i < 720; i++) {
    const t = i / 100,
      a = blocking(t),
      b = blocking(duration - t);
    assert.ok(Math.abs(a.lower - b.lower) < 0.00001);
    if (a.release > 0 || a.holdingProp) assert.ok(a.placed && a.lower === 1 && a.stand === 1);
    if (a.play) assert.ok(a.holdingProp && a.placed);
  }
  const advance = simulateStage();
  advance(0.92, { sketchId: 1 });
  assert.equal(advance(3, { sketchId: 1, tossId: 1 }).flight.height, 0);
  assert.ok(advance(duration - 3.92 + 0.76, { sketchId: 1, tossId: 1 }).flight.height > 0.96);
});
test("les choix du salon dépendent uniquement du sujet et du tirage commun, y compris avec les sauts", () => {
  const ever = new Set(),
    pauses = new Set();
  const topics = [
    "insecte",
    "film",
    "soleil",
    "musique",
    "samouraï",
    "microscope",
    "légende",
    "bataille",
    "ninja",
    "thé",
    "roman",
    "rien",
  ];
  let restingDuringBets = 0;
  for (let game = 0; game < 384; game++) {
    for (let n = 1; n <= 8; n++) {
      const data = {
        round: "carte" + game + "-" + n,
        show: "partie" + game,
        n,
        theme: "Insolite",
        question: "Quel sujet ? " + topics[game % topics.length],
      };
      const altered = { ...data, correct: 1, options: ["x", "y"], piles: [10, 0] };
      const s = programme(data),
        b = wagerScene(data);
      assert.deepEqual(s, programme(altered));
      assert.deepEqual(b, wagerScene(altered));
      if (s) {
        assert.equal(s.phase, "think");
        assert.notEqual(s.prop, "tea");
        ever.add(s.prop);
      }
      if (b) {
        assert.equal(b.phase, "bet");
        assert.notEqual(b.prop, s?.prop);
        assert.ok(b.delay >= 1.5 && b.delay < 9.25);
        ever.add(b.prop);
      }
      assert.ok(s || b);
      if (s && !b && n !== 8) restingDuringBets++;
      if (n === 1 && b) pauses.add(b.delay);
      if (s?.prop === "scroll") assert.notEqual(b?.prop, "tea");
      if (n === 8) assert.equal(b, undefined);
      const aside = asideFor(data);
      if (!b || n === 8) assert.deepEqual(aside, []);
      if (aside.length) assert.ok(aside[0].extra && aside.length === 1);
    }
  }
  assert.ok(restingDuringBets > 0);
  assert.ok(pauses.size > 30);
  assert.deepEqual([...ever].sort(), [...props].sort());
  const g = empty(),
    p = { id: "hana", name: "Hana", color: 0 };
  play(g, [p], p, { action: "start", round: g.round }, 0);
  const first = g.show;
  assert.ok(first);
  assert.equal(episodeOf(g).order, 1);
  const round = g.round;
  g.phase = "answer";
  g.skip = true;
  g.history.push({ n: 1, skip: true, saved: 50, theme: "Sciences" });
  play(g, [p], p, { action: "next", round }, 5000);
  assert.equal(g.n, 3);
  assert.equal(episodeOf(g).order, 2);
  assert.equal(g.show, first);
  assert.notEqual(g.round, round);
  g.phase = "end";
  play(g, [p], p, { action: "reset", round: g.round }, 9000);
  assert.notEqual(g.show, first);
});
test("les objets répondent seulement au thème et aux mots prononcés dans la question", () => {
  for (const [theme, q, mode] of [
    ["Japon", "Le thé vert ?", "tea"],
    ["Musique", "Qui a réalisé ce film ?", "clap"],
    ["Nature", "Quelles fleurs ?", "butterfly"],
    ["Histoire", "Quel instrument ?", "drum"],
    ["Japon", "Une question.", "fan"],
    ["Sports", "Quel roman ?", "scroll"],
    ["Sciences", "La lumière ?", "lens"],
  ])
    assert.equal(subject(theme, q), mode);
  const move = simulateStage(),
    episode = { show: "a", round: "numéro", n: 2, theme: "Sciences", question: "Quelle planète ?" };
  for (let i = 0; i < 256 && programme(episode)?.prop !== "lens"; i++)
    episode.round = episode.show = "scène" + i;
  assert.equal(programme(episode)?.prop, "lens");
  const stage = { phase: "think", episode };
  assert.equal(move(0.12, stage).prop, undefined);
  assert.equal(move(2.35, stage).prop, "lens");
  const atThree = move(duration, stage);
  assert.equal(atThree.prop, "lens");
  assert.ok(atThree.reading > 8.5);
  assert.equal(move(1.5, stage).prop, "lens");
  assert.notEqual(move(4.5, { ...stage, phase: "bet" }).prop, "lens");
});

test("le parchemin de répétition ne force aucune scène, une mise anticipée laisse finir le clap", () => {
  const move = simulateStage();
  const question = { act: "question", progress: 0.21, energy: 0.6 };
  assert.equal(move(0.07, { rehearsal: true, talking: true, acting: question }).prop, "scroll");
  assert.equal(move(2.4, { talking: true }).prop, "scroll");
  const episode = { n: 1, theme: "Cinéma", question: "Quel film ?", show: "genzo16", round: "act" };
  for (let i = 0; i < 200 && (programme(episode)?.prop !== "clap" || wagerScene(episode)); i++)
    episode.round = "studio" + i;
  assert.equal(programme(episode).prop, "clap");
  assert.equal(wagerScene(episode), undefined);
  const bet = simulateStage();
  assert.equal(bet(0.83, { phase: "think", episode }).prop, "clap");
  const state = { phase: "bet", episode: { ...episode, readFor: 0.83 } };
  assert.equal(bet(0.15, state).prop, "clap");
  const middle = bet(4, state);
  assert.equal(middle.prop, "clap");
  assert.ok(middle.reading > 4);
  assert.equal(bet(4, state).prop, "clap");
  assert.equal(bet(9, state).prop, undefined);
  assert.equal(bet(18, state).prop, undefined);
});
test("l’annonce des mises est prioritaire et l’aparté éventuel se termine avant la gorgée", () => {
  const board = {
    n: 3,
    theme: "Cuisine",
    question: "Le thé vert ?",
    show: "genzo16",
    round: "act",
    readFor: 12,
  };
  for (let i = 0; i < 1000 && !(wagerScene(board)?.prop === "tea" && asideFor(board).length); i++)
    board.show = board.round = "soir" + i;
  const act = wagerScene(board);
  assert.equal(act?.prop, "tea");
  assert.equal(asideFor(board).length, 1);
  assert.equal(mise(false)[0].text, "À vous de miser !");
  for (const speed of [0.8, 1, 1.3]) {
    const move = gestures(0.12);
    const heard = [];
    let silentAt = 1.332 / speed;
    let drink;
    for (let i = 0; i < 60 * 20; i++) {
      const now = i / 60;
      const frame = move(now, {
        ...rest,
        phase: "bet",
        episode: board,
        talking: now < silentAt,
        onRemark(line) {
          assert.ok(now > 1.332 / speed);
          assert.equal(line.extra, true);
          assert.equal(line.text, asideFor(board)[0].text);
          heard.push(now - act.delay);
          silentAt = now + 1.6 / speed;
          return true;
        },
      });
      if (frame.sip > 0.65) drink ??= now;
    }
    assert.equal(heard.length, 1);
    assert.ok(heard[0] >= 2 && heard[0] < 2.4);
    assert.ok(drink > silentAt);
  }
  assert.equal(mise(true)[0].text, "Une seule réponse. Tout, ou rien !");
});

test("une surprise demandée peut faire parler Genzō une seule fois sans interrompre une lecture", () => {
  const said = [];
  const request = { sketchId: 1, onSurprise: (prop) => said.push(prop) };
  const advance = simulateStage();
  advance(1.7, request);
  assert.deepEqual(said, []);
  advance(9.7, request);
  assert.deepEqual(said, ["butterfly"]);
  advance(7.5, { ...request, sketchId: 2, talking: true });
  advance(42, { ...request, sketchId: 2 });
  assert.deepEqual(said, ["butterfly"]);
  advance(4, { ...request, sketchId: 3, quiet: true });
  assert.deepEqual(said, ["butterfly"]);
});
test("la pièce quitte la main au démarrage même si un lancer est encore en cours", () => {
  for (const phase of ["theme", "think", "bet", "suspense", "answer", "end", "welcome"]) {
    const advance = simulateStage();
    assert.ok(advance(0.8, { phase: "lobby", tossId: 1 }).flight.height > 0.9);
    const state = {
      phase,
      tossId: 2,
      noCoin: phase === "welcome",
      acting: { act: "coin", energy: 0.94, progress: 0.1 },
    };
    for (let i = 0; i < 48; i++) {
      const move = advance(0.35, state);
      assert.equal(move.flight.height, 0);
      assert.equal(move.roll, 0);
      assert.ok(move.tossAge > 2);
    }
  }
});
test("les quatre nouveaux accessoires se rattachent aux questions et aux coulisses", () => {
  for (const [text, prop] of [
    ["Le sabre du samouraï", "katana"],
    ["Le casque de l’empereur", "kabuto"],
    ["Masque de théâtre", "oni"],
    ["Quel ninja ?", "kunai"],
  ]) {
    assert.equal(subject("Japon", text), prop);
    const move = simulateStage();
    let seen = [];
    for (let j = 0; j < 125; j++) {
      const pose = move(0.1, { noCoin: true, exhibition: true, exhibit: prop, quick: true, sketchId: 1 });
      if (pose.prop) seen.push(pose.prop);
      assert.equal(pose.flight.height, 0);
    }
    assert.ok(seen.length >= 55 && seen.length < 64);
    assert.deepEqual(new Set(seen), new Set([prop]));
  }
});

test("le regard alterne entre les deux mains actives et rend la priorité à la lecture", () => {
  const advance = simulateStage(),
    left = { x: 0.08, y: 0.71, amount: 0.16, seat: 0 },
    right = { x: 0.94, y: 0.34, amount: 0.68, seat: 1 };
  let active = [left, right];
  const state = { phase: "bet", carrying: () => active };
  const a = advance(0.71, state);
  assert.ok(a.aim < 0.09 && a.held > 0.95 && a.depth > 0.66);
  const b = advance(0.91, state);
  assert.ok(b.aim > 0.9 && b.depth < 0.395 && b.weight > a.weight);
  active = [left];
  assert.ok(advance(0.66, state).aim < 0.1);
  left.x = 0.67;
  assert.ok(advance(0.51, state).aim > 0.6);
  const host = advance(0.61, {
    ...state,
    talking: true,
    acting: { act: "choice", target: 0, energy: 0.5, progress: 0.4 },
  });
  assert.ok(host.aim < 0.05 && host.held < 0.05);
  const frozen = advance(0.15, { ...state, quiet: true });
  assert.equal(frozen.held, 0);
  assert.equal(frozen.weight, 0);
  active = [];
  assert.equal(advance(0.6, state).depth, 0);
});
