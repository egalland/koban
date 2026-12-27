import test from "node:test";
import assert from "node:assert/strict";
import { advance, empty, play, reveal } from "../lib/game.ts";
import { sum } from "../lib/types.ts";
import { questions } from "../lib/questions.ts";
const a = { id: "p1", name: "Jade", color: 0 },
  b = { id: "p2", name: "Aki", color: 1 };
function run() {
  const g = empty();
  let time = 1000;
  const cmd = (action, props = {}, actor = a) =>
    play(g, [a, b], actor, { round: g.round, action, ...props }, time);
  const tick = () => {
    time = g.until;
    assert.ok(advance(g, [a, b], time));
  };
  const go = () => {
    cmd("vote", { to: 0 });
    cmd("vote", { to: 1 }, b);
    assert.equal(g.theme, g.themes[0]);
  };
  const move = (to, amount = 50, from = -1) => cmd("move", { from, to, amount });
  assert.equal(cmd("start"), undefined);
  return { g, cmd, tick, go, move };
}
test("160 questions uniques, des choix distincts à chaque niveau", () => {
  assert.equal(new Set(questions.map((q) => q.text)).size, 160);
  assert.equal(new Set(questions.map((q) => q.theme)).size, 10);
  for (const q of questions) {
    assert.equal(new Set(q.answers).size, 4);
    assert.ok(q.fact && q.text);
  }
});
test("votes à égalité, réflexion imposée et corrigé caché", () => {
  const { g, go, cmd, move } = run();
  go();
  assert.equal(g.phase, "think");
  assert.equal(g.until - g.since, 12000);
  assert.ok(move(0));
  assert.equal(reveal(g).correct, -1);
  assert.equal(reveal(g).fact, "");
  assert.equal("deck" in reveal(g), false);
  assert.ok(cmd("ready", {}, b));
  assert.equal(cmd("ready"), undefined);
  assert.equal(g.until - g.since, 45000);
});
test("répartition, conservation des pièces, une trappe vide et bonus non cumulable", () => {
  const { g, move, go, cmd } = run();
  go();
  cmd("ready");
  for (let i = 0; i < 3; i++) assert.equal(move(i, 5), undefined);
  assert.ok(move(3));
  assert.equal(sum(g.piles), 15);
  assert.equal(move(3, 5, 0), undefined);
  assert.equal(sum(g.piles), 15);
  assert.ok(move(0, -5));
  assert.ok(move(9));
  assert.ok(move(0, 1.3));
  assert.ok(cmd("validate"));
  assert.equal(cmd("bonus"), undefined);
  assert.equal(g.until - g.since, 55000);
  assert.ok(cmd("bonus"));
  assert.equal(cmd("clear"), undefined);
  assert.equal(sum(g.piles), 0);
});
test("questions 1, 3, 5, 7 et 8, sans saut de la finale, sceau et revanche", () => {
  const { g, tick, move, go, cmd } = run();
  for (const n of [1, 3, 5, 7, 8]) {
    assert.equal(g.n, n);
    go();
    tick();
    assert.equal(g.phase, "bet");
    assert.equal(g.options.length, n < 5 ? 4 : n < 8 ? 3 : 2);
    if (n === 8) {
      assert.equal(g.until, 0);
      assert.ok(cmd("bonus"));
      move(1 - g.correct, 1);
      assert.equal(sum(g.piles), 50);
    } else assert.equal(g.until - g.since, n < 5 ? 45000 : 30000);
    move(g.correct);
    assert.equal(cmd("validate"), undefined);
    assert.equal(g.phase, "suspense");
    assert.equal(reveal(g).correct, -1);
    tick();
    assert.equal(g.won, n === 8 ? 100 : 50);
    if (n !== 8) assert.equal(cmd("next"), undefined);
  }
  assert.equal(g.phase, "end");
  assert.equal(g.history.length, 5);
  cmd("reset");
  assert.equal(g.phase, "theme");
  assert.equal(g.total, 50);
  assert.equal(g.history.length, 0);
});
test("seule la bonne mise survit au chrono et le sceau peut être perdu", () => {
  const { g, go, tick, move, cmd } = run();
  go();
  tick();
  move(g.correct, 10);
  const other = (g.correct + 1) % 4;
  move(other, 5);
  assert.equal(g.on, g.correct);
  assert.equal(cmd("seal", { to: other }), undefined);
  tick();
  tick();
  assert.equal(g.won, 10);
  assert.ok(!g.seal);
  assert.ok(!g.skip);
  cmd("next");
  assert.equal(g.total, 10);
  assert.equal(g.n, 2);
});
test("expiration automatique et fin de partie sans dépôts", () => {
  const { g, tick } = run();
  tick();
  tick();
  tick();
  tick();
  assert.equal(g.phase, "end");
  assert.equal(g.won, 0);
});
test("une mise d’une ancienne manche ne traverse pas le changement de question", () => {
  const { g, go, cmd, move, tick } = run();
  const round = g.round;
  go();
  tick();
  move(g.correct);
  cmd("validate");
  tick();
  cmd("next");
  go();
  tick();
  assert.ok(cmd("move", { round, amount: 50, to: 0 }));
  assert.equal(sum(g.piles), 0);
});
