import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { lineKey, reading, reactions, welcome, encores } from "../lib/lines.ts";
import { empty, play } from "../lib/game.ts";
const base = new URL("../public/voix/", import.meta.url);
const index = JSON.parse(readFileSync(new URL("partition.json", base)));
const catalogue = JSON.parse(execFileSync(process.execPath, ["scripts/voix/catalogue.mjs"]));
test("chaque réplique possède un extrait MP3 bien délimité et des poses à 30 Hz", () => {
  const ends = new Map(),
    assets = new Map();
  assert.equal(Object.keys(index).length, catalogue.length);
  for (const { text, key, part } of catalogue) {
    assert.equal(key, lineKey(text));
    assert.ok(Object.hasOwn(index, key), text);
    const [file, start, length, poses, power] = index[key];
    assert.equal(file, part);
    if (!assets.has(file)) assets.set(file, readFileSync(new URL(file + ".mp3", base)));
    const block = assets.get(file);
    assert.equal(ends.get(file) || 0, start);
    assert.ok(start + length <= block.byteLength, text);
    assert.equal(block[start], 255, text);
    assert.equal(block[start + 1] & 0xe0, 0xe0, text);
    assert.match(poses, /^[0-8]+$/);
    assert.equal(power.length, poses.length, text);
    assert.match(power, /^[0-9a-f]+$/, text);
    assert.match(poses, /[1-8]/, text);
    assert.ok(Math.abs(poses.length / 30 - (length * 8) / 56000) < 0.14, text);
    ends.set(file, start + length);
  }
  for (const [name, bytes] of assets) assert.equal(ends.get(name), bytes.byteLength);
});
test("la voix couvre aussi les phases, les quatre lettres, les bonus et les montants de la finale", () => {
  const player = { id: "hana", name: "Hana", color: 0 };
  for (const solo of [true, false]) {
    const g = empty();
    function check() {
      for (const line of reading(g, solo)) assert.ok(index[lineKey(line.text)], line.text);
    }
    check();
    play(g, [player], player, { action: "start", round: g.round }, 0);
    check();
    play(g, [player], player, { action: "vote", to: 1, round: g.round }, 0);
    check();
    for (const phase of ["bet", "suspense", "answer", "end"]) {
      g.phase = phase;
      for (let i = 0; i < 4; i++) {
        g.correct = i;
        for (let n = 0; n <= 50; n++) {
          g.won = phase === "end" ? n * 2 : n;
          check();
        }
      }
    }
  }
});
test("les gestes suivent les prises jouées et les bruits de jeu restent facultatifs", () => {
  const expressions = Object.values(reactions);
  assert.equal(expressions.length, 12);
  assert.deepEqual(new Set(encores.flat()), new Set(expressions));
  const master = JSON.parse(readFileSync(new URL("../scripts/voix/maitre.json", import.meta.url)));
  for (const [key, cue] of Object.entries(master)) assert.deepEqual(index[key], ["maitre", ...cue], key);
  for (const l of [...welcome, ...expressions]) {
    const [file, , , poses, power] = index[lineKey(l.text)];
    assert.equal(file, "maitre", l.text);
    assert.match(power, /[1-9a-f]/, l.text);
    assert.equal(power.length, poses.length, l.text);
  }
  assert.ok(expressions.every((l) => l.extra));
  assert.ok(welcome.find((l) => l.act === "laugh" && l.extra));
  assert.ok(welcome.find((l) => l.act === "cough" && l.extra));
  assert.ok(welcome.filter((l) => !l.extra).length >= 5);
});
