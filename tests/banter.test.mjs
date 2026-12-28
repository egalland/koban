import test from "node:test";
import { strict as assert } from "node:assert";
import { advance, empty, play, reveal } from "../lib/game.ts";
import { lineKey } from "../lib/lines.ts";
import { taunts, banterLine } from "../lib/banter.ts";
import { readFileSync } from "node:fs";

const a = { id: "p1", name: "Jade", color: 0 },
  b = { id: "p2", name: "Aki", color: 1 };
const point = { zone: "bank", x: 0.3, y: 0.5 };
function stage(round = "test", extra = {}) {
  const g = Object.assign(empty(), {
    round,
    phase: "bet",
    n: 1,
    piles: [0, 0, 0, 0],
    options: ["a", "b", "c", "d"],
    correct: 0,
    since: 10000,
    until: 55000,
    ...extra,
  });
  const cmd = (action, opts = {}, t = 25000, person = a) =>
    play(g, [a, b], person, { action, round: g.round, ...opts }, t);
  const move = (to, amount = 50, from = -1, t = 25000, person = a) =>
    assert.equal(cmd("move", { from, to, amount }, t, person), undefined);
  return { g, cmd, move };
}
function sample(setup, kind, extra = {}) {
  for (let i = 0; i < 500; i++) {
    const run = stage("tirage-" + i, extra);
    setup(run);
    if (run.g.taunt?.kind === kind) return run;
  }
  assert.fail("Aucune réplique de type " + kind);
}

test("un tapis en un geste, parfois, même réplique au clic et au glisser en équipe", () => {
  let count = 0;
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const id = "geste-" + i;
    const { g, move } = stage(id);
    move(1);
    const second = stage(id, { correct: 3 });
    assert.equal(second.cmd("lift", { grip: "a", from: -1, point, amount: 50 }), undefined);
    assert.equal(second.g.taunt, undefined);
    assert.equal(second.cmd("drop", { grip: "a", to: 3 }), undefined);
    assert.deepEqual(g.taunt, second.g.taunt);
    const view = reveal(g);
    assert.equal("watch" in view, false);
    assert.equal("memory" in view, false);
    assert.equal(view.correct, -1);
    if (!view.taunt) continue;
    assert.equal(view.taunt.kind, "sweep");
    assert.equal(reveal(g, view.taunt.at + 4500).taunt, undefined);
    assert.deepEqual(Object.keys(view.taunt).sort(), ["at", "kind", "text"]);
    count++;
    seen.add(view.taunt.text);
    move(2, 50, 1, 54900, b);
    assert.deepEqual(g.taunt, view.taunt);
  }
  assert.ok(count > 155 && count < 290, count);
  assert.deepEqual(seen, new Set(taunts.sweep));
});
test("pas de tapis pour une pile complétée en plusieurs fois, ni pour la finale imposée", () => {
  for (let i = 0; i < 100; i++) {
    const normal = stage("serie" + i);
    for (let n = 0; n < 5; n++) normal.move(0, 10);
    assert.equal(normal.g.taunt, undefined);
    const final = stage("unique" + i, { n: 8, until: 0, piles: [0, 0] });
    final.move(0);
    final.move(1);
    assert.equal(final.g.taunt, undefined);
  }
});
test("pas de réaction aux prises, annulations, reclassements, rejets et dépôts fictifs", () => {
  const { g, cmd, move } = stage();
  cmd("clear");
  cmd("lift", { grip: "1", point, amount: 50 });
  cmd("cancel", { grip: "1" });
  cmd("lift", { grip: "2", point, amount: 50 });
  assert.ok(cmd("drop", { grip: "2", to: 12 }));
  assert.equal(g.watch, undefined);
  move(0, 5);
  move(1, 5);
  move(2, 5);
  const state = structuredClone(g.watch);
  cmd("lift", { grip: "3", point, from: 1, amount: 5 });
  cmd("drop", { grip: "3", to: 1, slot: 0 }, 54900);
  assert.ok(cmd("move", { amount: 5, to: 3 }, 54910));
  assert.deepEqual(g.watch, state);
  assert.equal(g.taunt, undefined);
});
test("demi-tour au gong en direct, via la réserve ou après une reprise totale", () => {
  for (const path of ["direct", "bank", "clear"]) {
    const { g } = sample(({ cmd, move }) => {
      move(2, 10);
      if (path === "bank") move(-1, 10, 2, 52400);
      if (path === "clear") cmd("clear", {}, 52400);
      move(0, 10, path === "direct" ? 2 : -1, 54960);
    }, "late");
    assert.equal(g.taunt.at, 54960);
    advance(g, [a, b], 55000);
    assert.equal(g.phase, "suspense");
    assert.equal(reveal(g).taunt.kind, "late");
  }
});
test("ni fausse hésitation ni alerte sur l'ancienne échéance après le bonus", () => {
  const { g, cmd, move } = stage();
  move(1, 5);
  move(-1, 5, 1, 52000);
  move(1, 5, -1, 52400);
  assert.equal(g.watch.switches, 0);
  assert.equal(g.taunt, undefined);
  cmd("bonus", {}, 53000);
  move(0, 5, 1, 54900);
  assert.equal(g.until, 65000);
  assert.equal(g.taunt, undefined);
});
test("chorégraphie à deux, partage égal, allers-retours et retour en réserve", () => {
  sample(({ move }) => {
    move(0, 10);
    move(0, 5, -1, 25710, b);
  }, "duo");
  sample(({ move }) => {
    for (const t of [0, 1]) for (const k of [10, 10, 5]) move(t, k);
  }, "split");
  sample(({ move }) => {
    move(0, 5);
    move(1, 5, 0);
    move(2, 5, 1);
    move(1, 5, 2);
  }, "shuffle");
  sample(({ move, cmd }) => {
    move(1, 10);
    move(0, 10);
    move(1, 10);
    cmd("clear");
  }, "undo");
  for (const [actor, time, to] of [
    [a, 25080, 1],
    [b, 26500, 1],
    [b, 25120, 2],
  ]) {
    const { g, move } = stage();
    move(1, 5);
    move(to, 10, -1, time, actor);
    assert.deepEqual(g.watch.tried, []);
  }
});
test("le tirage ne se relance pas à force de clics et le budget suit les sauts de question", () => {
  const run = sample(({ move }) => move(0), "sweep");
  const { g, cmd } = run;
  const memory = structuredClone(g.memory);
  cmd("validate");
  advance(g, [a, b], 27800);
  assert.equal(g.phase, "answer");
  cmd("next", {}, 31000);
  assert.equal(g.n, 3);
  assert.deepEqual(g.memory, memory);
  assert.equal(g.taunt, undefined);
  assert.equal(g.watch, undefined);
  const prior = { ...memory, last: 1000, lines: taunts.sweep.slice(0, 2) };
  const second = sample(({ move }) => move(0), "sweep", { memory: prior });
  assert.ok(!prior.lines.includes(second.g.taunt.text));
  assert.equal(second.g.memory.lines.length, 3);
  const third = stage(second.g.round, { memory: { ...second.g.memory, last: 0 } });
  third.move(0);
  assert.equal(third.g.taunt, undefined);
  const fast = stage(second.g.round, { memory: { ...prior, last: 24000 } });
  fast.move(0);
  assert.equal(fast.g.taunt, undefined);
  second.g.phase = "end";
  second.cmd("reset", {}, 60000);
  assert.equal(second.g.memory, undefined);
  assert.equal(second.g.taunt, undefined);
  const quiet = Array.from({ length: 80 }, (_, i) => stage("calme-" + i)).find((r) => {
    r.move(0);
    return !r.g.taunt;
  });
  assert.ok(quiet);
  for (let i = 0; i < 10; i++) {
    quiet.move(-1, 50, 0, 52200);
    quiet.move(0, 50, -1, 52400);
    assert.equal(quiet.g.taunt, undefined);
  }
  assert.deepEqual(quiet.g.watch.tried, ["sweep"]);
});
test("chaque pique possède une prise courte pour le créneau du suspense", () => {
  const index = JSON.parse(readFileSync(new URL("../public/voix/partition.json", import.meta.url)));
  const texts = new Set();
  for (const [kind, lines] of Object.entries(taunts))
    for (const text of lines) {
      assert.ok(!texts.has(text));
      texts.add(text);
      const entry = index[lineKey(text)];
      assert.equal(entry?.[0], "chambrage", text);
      assert.ok(entry[2] <= 23800, text);
      assert.ok(banterLine({ kind, text, at: 0 }).extra);
    }
});
