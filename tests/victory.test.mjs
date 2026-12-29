import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { empty, advance, play, reveal } from "../lib/game.ts";
import { sum } from "../lib/types.ts";
import { questions } from "../lib/questions.ts";
import { chronicle } from "../lib/chronicle.ts";
import { honours, proclamation, curtainRise } from "../lib/victory.ts";
import { lineKey, reading, cash } from "../lib/lines.ts";
import { armBeat } from "../lib/hosting.ts";
import { cutLetters } from "../app/scene/cuts.ts";

const player = { name: "Hana", id: "a", color: 0 };
function game(split, lose = false) {
  const g = empty();
  let time = 0;
  function doIt(action, input = {}) {
    assert.equal(play(g, [player], player, { action, round: g.round, ...input }, time), undefined);
  }
  function tick() {
    time = g.until;
    assert.ok(advance(g, [player], time));
  }
  doIt("start");
  while (g.phase !== "end") {
    doIt("vote", { to: 0 });
    doIt("ready");
    const wrong = (g.correct + 1) % g.options.length;
    const bet = (to, amount = 50) => doIt("move", { from: -1, to, amount });
    if (split && g.n === 1) {
      bet(wrong, 10);
      doIt("seal", { to: wrong });
      bet(g.correct, 10);
      bet(g.correct, 5);
    } else {
      if (split && g.n === 2) bet(wrong, 5);
      bet(g.n === 8 && lose ? wrong : g.correct);
    }
    if (sum(g.piles) === g.total) doIt("validate");
    else tick();
    const hidden = reveal(g);
    assert.equal(hidden.phase, "suspense");
    assert.equal(hidden.correct, -1);
    assert.equal(hidden.fact, "");
    assert.ok(hidden.history.every((r) => !("tally" in r)));
    tick();
    if (g.phase === "answer") doIt("next");
  }
  return { g, doIt };
}
test("trappes, réserve oubliée et sauts se réconcilient avec le trésor final", () => {
  const { g, doIt } = game(true);
  const end = reveal(g),
    ledger = chronicle(end);
  assert.equal(ledger.start, 50);
  assert.equal(ledger.kept, 10);
  assert.equal(ledger.lost, 40);
  assert.equal(ledger.fallen, 15);
  assert.equal(ledger.unbet, 25);
  assert.equal(ledger.bonus, 0);
  assert.equal(ledger.unknown, 0);
  assert.deepEqual(
    ledger.chapters.map((r) => r.kept),
    [15, 10, 10, 10, 10, 10, 10, 10],
  );
  assert.deepEqual(
    ledger.chapters.filter((r) => r.skipped).map((r) => r.n),
    [4, 6],
  );
  const first = ledger.chapters[0].tally;
  assert.equal(first.piles[first.sealOn], 10);
  assert.equal(first.piles[first.correct], 15);
  assert.equal(first.options[first.correct], questions.find((q) => q.text === first.question).answers[0]);
  for (const row of ledger.chapters) {
    assert.equal(row.start, row.kept + row.lost);
    if (row.skipped) assert.equal(row.tally, undefined);
    else assert.equal(sum(row.tally.piles) + row.unbet, row.start);
  }
  assert.equal(ledger.kept + ledger.bonus, g.won);
  const copy = chronicle(JSON.parse(JSON.stringify(end)));
  assert.deepEqual(JSON.parse(JSON.stringify(copy)), JSON.parse(JSON.stringify(ledger)));
  doIt("reset");
  assert.equal(g.history.length, 0);
  assert.equal(g.total, 50);
});
test("le bonus du sceau ne crée aucune pièce sur la courbe, même dans un ancien salon", () => {
  const { g } = game(false);
  assert.equal(g.won, 100);
  assert.equal(g.history.length, 5);
  for (const old of [false, true]) {
    if (old) for (const r of g.history) delete r.tally;
    const { chapters, kept, fallen, bonus, unbet } = chronicle(reveal(g));
    assert.deepEqual(
      chapters.map((c) => c.n),
      [1, 2, 3, 4, 5, 6, 7, 8],
    );
    assert.ok(chapters.every((c) => c.kept === 50));
    assert.equal(fallen + unbet, 0);
    assert.equal(kept, 50);
    assert.equal(bonus, 50);
    assert.equal(chapters.at(-1).tally.question, g.question);
  }
  const cue = g.curtain;
  assert.ok(armBeat(cue, curtainRise / 1000 + 0.4, -1).y > 0, "la main monte pendant le titre");
});
test("une partie commencée avant la mise à jour conserve ses pertes sans les attribuer à tort aux trappes", () => {
  const { g } = game(true);
  delete g.history[0].tally;
  const book = chronicle(reveal(g));
  assert.equal(book.unknown, 35);
  assert.equal(book.fallen, 5);
  assert.equal(book.kept, 10);
  assert.equal(book.unbet, 0);
  assert.equal(book.lost, book.unknown + book.fallen + book.unbet);
});
test("les vingt appels de victoire sont doublés, communs au salon et audibles sans les apartés", () => {
  const { g } = game(true);
  const pack = JSON.parse(readFileSync(new URL("../public/voix/partition.json", import.meta.url)));
  const themes = new Set(questions.filter((q) => q.level === 4).map((q) => q.theme));
  assert.deepEqual(new Set(Object.keys(honours)), themes);
  const lines = new Set();
  for (const theme of themes)
    for (let variant = 0; variant < 4; variant++) {
      const final = { ...g, theme, curtain: { ...g.curtain, variant } };
      const phrase = proclamation(final);
      assert.match(phrase, /^Victoire ! .+/);
      assert.equal(pack[lineKey(phrase)][0], "victoires");
      lines.add(phrase);
      for (const solo of [true, false]) {
        const [answer, call, ...after] = reading(final, solo, true);
        assert.equal(answer.text, g.options[g.correct]);
        assert.equal(call.text, phrase);
        assert.ok(!call.extra);
        assert.equal(call.delay, curtainRise);
        assert.equal(reading(final, solo, false)[0].delay, 0);
        assert.ok(after.some((l) => l.text === cash(g.won)));
        assert.ok(!after.some((l) => l.text === g.options[g.correct]));
        assert.equal(after.at(-1).text, g.fact);
      }
    }
  assert.equal(lines.size, 20);
});
test("une défaite, même en finale, ne lance pas la proclamation", () => {
  const { g } = game(false, true);
  assert.equal(g.won, 0);
  assert.equal(chronicle(g).fallen, 50);
  assert.equal(g.curtain.outcome, "loss");
  assert.ok(reading(g, true).every((l) => !l.text.startsWith("Victoire !")));
});
test("les lettres découpées de la victoire gardent les contreformes et le point séparé", () => {
  const { outlines, span } = cutLetters("VICTOIRE !");
  assert.equal(outlines.length, 10);
  assert.equal(outlines.filter((o) => o.hole).length, 2);
  assert.ok(outlines.every((o) => o.form.every(([x, y]) => Math.abs(x) <= span / 2 + 6 && Math.abs(y) < 59)));
});
