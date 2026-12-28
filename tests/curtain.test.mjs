import { armBeat, isEnding } from "../lib/hosting.ts";
import test from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { drawCurtain, stageResult, situation, curtainWords } from "../lib/curtain.ts";
import { choreography, performanceAt, sampledCurtain, cast, flourishAt } from "../lib/acting.ts";
import { scenes, shelf, scenario } from "../lib/showcase.ts";
import { advance, empty, play, reveal } from "../lib/game.ts";
import { lineKey, reading } from "../lib/lines.ts";
import { bank } from "../lib/coins.ts";

const seats = ["Akira", "Aoi", "Mari"].map((name, i) => ({ name, id: "personne-" + i, color: i }));
const table = (saved = 1, total = 50, n = 4) => ({
  ...empty(),
  phase: "answer",
  n,
  total,
  correct: 1,
  theme: "Japon",
  pieces: bank(total),
  piles: [total - saved, saved, 0, 0],
  options: ["A", "B", "C", "D"],
  fact: "Une explication.",
  won: saved,
});
const first = () => 0;

test("le commentaire décrit les pièces sauvées et distingue le sceau de la mise", () => {
  const examples = {
    last: [table(1)],
    guard: [table(1, 1)],
    clean: [table(50)],
    chain: [{ ...table(50), history: [{ skip: true }] }],
    escape: [table(11, 12)],
    half: [table(25)],
    heavy: [table(3)],
    saved: [table(31)],
    bust: [table(0)],
    tardy: [{ ...table(0), piles: [0, 0, 0, 0] }],
    duet: [table(50), 2],
    team: [table(50), 3],
    snatch: [table(39), 1, true],
    win: [table(45, 45, 8)],
    double: [{ ...table(3, 3, 8), won: 6 }],
    jackpot: [{ ...table(50, 50, 8), won: 100 }],
  };
  assert.deepEqual(new Set(Object.keys(examples)), new Set(Object.keys(curtainWords)));
  for (const [kind, input] of Object.entries(examples)) assert.equal(situation(...input), kind);
  assert.equal(situation(table(1, 50, 6), 3, true), "last");
  assert.equal(situation(table(1, 1, 8), 1, true), "win");
  assert.equal(situation({ ...table(1, 1, 8), won: 2 }), "double");
});
test("la salle réserve des silences et évite les reprises quand la banque a encore des répliques", () => {
  const g = table(50);
  assert.equal(
    drawCurtain(g, 30000, seats, () => 0.9999),
    undefined,
  );
  const a = drawCurtain(g, 30000, seats, first);
  assert.equal(a.cue.kind, "clean");
  g.said = [a.text];
  const b = drawCurtain(g, 30000, seats, first);
  assert.notEqual(a.text, b.text);
  g.taunt = { at: 26000 };
  assert.equal(drawCurtain(g, 30000, seats, first), undefined);
  g.taunt = undefined;
  g.history = [{ encore: "saved" }, { encore: "half" }];
  assert.equal(drawCurtain(g, 30000, seats, first), undefined);
  g.history.push({}, { encore: "last" }, {});
  assert.equal(drawCurtain(g, 30000, seats, first), undefined);
  g.n = 8;
  assert.ok(drawCurtain(g, 30000, seats, first));
  g.history.push({ encore: "clean" });
  assert.equal(drawCurtain(g, 30000, seats, first), undefined);
});
test("la trappe la plus lourde déclenche le premier coup d’œil et le sauvetage le ramène aux joueurs", () => {
  const g = { ...table(31), piles: [2, 31, 16, 1], placements: {} };
  for (let i = 0; i < 31; i++) {
    g.pieces[i].zone = 1;
    g.placements[i] = { by: seats[i < 27 ? 2 : 0].id, late: i >= 14 };
  }
  const { cue } = drawCurtain(g, 50000, seats, first);
  assert.equal(cue.kind, "snatch");
  assert.deepEqual(cue.players, [1, -1]);
  assert.equal(cue.focus, 2 / 3);
  assert.equal(cue.impact, 0.274 + 2 * 0.138);
  assert.equal(performanceAt(cue, cue.impact + 1.6).aim < 0, true);
  for (const p of Object.values(g.placements)) p.late = false;
  assert.equal(drawCurtain(g, 50000, seats, first).cue.kind, "saved");
  assert.equal(drawCurtain(g, 50000, [seats[0], seats[1]], first).cue.players.length, 1);
});
test("la dernière main qui a réellement changé de trappe compte, une prise annulée ne compte pas", () => {
  const g = { ...table(0), phase: "bet", piles: [0, 0, 0, 0], correct: 1, since: 1000, until: 46000 };
  const cmd = (i, action, fields = {}, at = 1920) =>
    assert.equal(play(g, seats, seats[i], { action, round: g.round, ...fields }, at), undefined);
  cmd(0, "move", { from: -1, to: 1, amount: 10 });
  cmd(1, "move", { from: -1, to: 1, amount: 50 });
  cmd(2, "lift", { from: 1, grip: "a", amount: 5, point: { zone: "a1", x: 0.5, y: 0.5 } });
  cmd(2, "cancel", { grip: "a" });
  assert.deepEqual(drawCurtain({ ...g, taunt: undefined }, 52000, seats, first).cue.players, [0, -1]);
  cmd(2, "move", { from: 1, to: 2, amount: 10 }, 43500);
  cmd(2, "move", { from: 2, to: 1, amount: 10 }, 43900);
  assert.equal(drawCurtain({ ...g, taunt: undefined }, 52000, seats, first).cue.kind, "team");
  cmd(1, "move", { from: 1, to: -1, amount: 50 }, 44200);
  assert.equal(Object.keys(g.placements).length, 0);
  cmd(0, "move", { from: -1, to: 1, amount: 50 }, 44300);
  assert.equal(drawCurtain({ ...g, taunt: undefined }, 52000, seats, first).cue.kind, "clean");
});
test("aucune piste avant les trappes, même réplique et même mouvement pour tout le salon", (t) => {
  const g = {
    ...table(1),
    phase: "suspense",
    until: 5600,
    placements: { 14: { by: seats[1].id, late: false } },
  };
  g.pieces[14].zone = 1;
  const hidden = reveal(g);
  assert.equal(hidden.correct, -1);
  assert.equal("placements" in hidden, false);
  assert.equal("curtain" in hidden, false);
  t.mock.method(Math, "random", first);
  assert.ok(advance(g, seats, g.until));
  assert.equal(g.phase, "answer");
  const shown = reveal(g);
  assert.equal(shown.curtain.kind, "last");
  assert.deepEqual(shown.curtain.players, [0]);
  assert.equal("placements" in g, false);
  assert.ok(shown.quip && curtainWords.last.includes(shown.quip));
  assert.equal(JSON.stringify(shown.curtain).includes("personne-"), false);
  assert.equal(advance(g, seats, 8500), false);
  assert.deepEqual(reveal(g), shown);
  assert.equal(play(g, seats, seats[0], { action: "next", round: g.round }, 9520), undefined);
  assert.equal(g.curtain, undefined);
  assert.equal(g.history[0].encore, "last");
});
test("les mouvements écrits sont complets, finis et adaptés aux places de ce salon", () => {
  assert.equal(new Set(Object.values(choreography)).size, 8);
  assert.deepEqual(new Set(cast), new Set(Object.keys(curtainWords)));
  assert.equal(cast.length, 16);
  for (const [i, name] of cast.entries()) {
    const { curtain } = scenario(name, 1);
    const age = curtain.impact + 0.75;
    const accent = flourishAt(curtain, age);
    assert.equal(accent.kind, name);
    assert.equal(accent.strength, 1);
    assert.equal(flourishAt(curtain, curtain.impact + 2.6), undefined);
    assert.equal(Math.floor(sampledCurtain(curtain, age, 0) / 12), i);
  }
  for (const kind of Object.keys(curtainWords)) {
    for (let take = 0; take < 4; take++) {
      const { curtain: cue } = scenario(kind, take);
      assert.equal(cue.kind, kind);
      let active = 0,
        steps = 0;
      for (let i = 0; i < 135; i++) {
        const a = performanceAt(cue, i / 30, 0.8);
        assert.ok(Object.values(a).every(Number.isFinite));
        assert.ok(Math.abs(a.aim) <= 1.00001);
        if (a.active > 0) active++;
        const index = sampledCurtain(cue, i / 30, i % 5);
        if (index !== undefined) {
          assert.ok(index >= 0 && index < cast.length * 12);
          steps++;
        }
      }
      assert.ok(active >= 50 && steps > 50);
      if (isEnding(cue)) {
        assert.ok(active > 125);
        assert.ok(performanceAt(cue, 4.51).active > 0.7);
        assert.deepEqual(performanceAt(cue, 8.77), performanceAt(undefined, 1));
      } else {
        assert.ok(active < 100);
        assert.deepEqual(performanceAt(cue, 4.51), performanceAt(undefined, 1));
      }
    }
  }
  const { curtain } = scenario("duet", 1);
  const left = performanceAt({ ...curtain, players: [-0.8] }, 1.7);
  const right = performanceAt({ ...curtain, players: [0.8] }, 1.7);
  assert.ok(left.aim < -0.6 && right.aim > 0.6);
  assert.notDeepEqual(left.turn, right.turn);
});
test("les apartés sont doublés et la lecture sans aparté garde corrigé, gain et explication", () => {
  const index = JSON.parse(readFileSync(new URL("../public/voix/partition.json", import.meta.url)));
  const words = Object.values(curtainWords).flat();
  assert.equal(new Set(words).size, 54);
  for (const text of words) assert.equal(index[lineKey(text)][0], "trappes");
  const g = { ...table(), curtain: scenario("last", 2).curtain, quip: words[0] };
  const [intro, ...details] = reading(g, false);
  assert.equal(intro.text, words[0]);
  assert.equal(intro.extra, true);
  assert.equal(intro.delay, g.curtain.impact * 1000);
  assert.deepEqual(reading(g, false, false), details);
  assert.ok(details.some((l) => l.text === "B"));
  assert.ok(details.some((l) => l.text === g.fact));
  assert.ok(details.length >= 4);
});
test("les coulisses utilisent la distribution du jeu, le kōban est réservé à sa propre démonstration", () => {
  assert.deepEqual(new Set(scenes.map(([k]) => k)), new Set(Object.keys(curtainWords)));
  assert.equal(shelf.length, 12);
  for (const [k] of [...scenes, ...shelf]) {
    const shot = scenario(k, 3);
    assert.equal(shot.noCoin, k !== "coin");
    assert.equal(Boolean(shot.exhibit) + Boolean(shot.curtain), k === "coin" ? 0 : 1);
  }
});

test("même après une boutade, la scène de résultat suit le gain et les places des joueurs", () => {
  for (const [saved, total, n, expect] of [
    [0, 50, 1, "loss"],
    [1, 1, 8, "win"],
    [45, 50, 8, "win"],
    [15, 50, 3, undefined],
  ]) {
    const g = { ...table(saved, total, n), taunt: { at: 29000 } };
    const { cue, text } = stageResult(g, 30000, seats, first);
    assert.equal(text, undefined);
    assert.equal(cue.outcome, expect);
    assert.ok(performanceAt(cue, 0.96, 0.5).active > 0.7);
    if (cue.outcome) {
      const late = performanceAt(cue, 5.102, 0.67);
      assert.ok(late.active > 0.684);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 257; i++)
          assert.ok(Object.values(armBeat(cue, i / 30, s)).every(Number.isFinite));
        assert.equal(armBeat(cue, 8.79, s).weight, 0);
      }
    }
  }
  const defeat = scenario("bust", 2).curtain,
    win = scenario("win", 2).curtain;
  assert.equal(armBeat(defeat, 2.788, -1).brow, 1);
  assert.ok(performanceAt(win, 3.124).bow > 0.39);
  assert.ok(armBeat(win, 1.297, 1).y > armBeat(defeat, 1.297, 1).y + 1.18);
  assert.equal(scenario("beard", 1).exhibit, "beard");
});
