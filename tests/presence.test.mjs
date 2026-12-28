import test from "node:test";
import { strict as assert } from "node:assert";
import { taunts } from "../lib/banter.ts";
import { presence, reaction, roles, stills, teaseTimes } from "../lib/presence.ts";

const rest = { phase: "bet", quiet: false, talking: false, mood: 0 };
const cue = (kind, at = 800) => ({ kind, at, text: taunts[kind][0] });
test("la mimique survit au gong, sans repartir avec les synchronisations", () => {
  const move = presence(0.42);
  for (let frame = 0; frame < 144; frame++) {
    const age = frame / 60;
    const { quip } = move(
      age,
      1 / 60,
      { ...rest, taunt: cue("late"), phase: age < 0.163 ? "bet" : "suspense" },
      0,
    );
    if (frame === 12) assert.ok(quip.startle > 1);
    if (frame === 63) assert.ok(quip.grin > 0.98);
    if (age >= 2.1) assert.equal(quip.active, 0);
  }
  assert.equal(move(2.42, 0.02, { ...rest, taunt: cue("late") }, 0).quip.startle, 0);
  assert.equal(move(2.45, 0.03, { ...rest, taunt: cue("late", 1400) }, 0).quip.active, 0);
  assert.ok(move(2.65, 0.2, { ...rest, taunt: cue("late", 1400) }, 0).quip.active > 0.9);
});
test("les six gestes ont des rythmes et des expressions distincts", () => {
  assert.deepEqual(new Set(roles), new Set(Object.keys(taunts)));
  const beats = new Set();
  for (const kind of roles) {
    const sequence = teaseTimes.map((t) => reaction(kind, t));
    for (const pose of sequence) for (const n of Object.values(pose)) assert.ok(Number.isFinite(n));
    beats.add(JSON.stringify(sequence));
    assert.ok(sequence.some((p) => p.eyebrow > 0.19));
    assert.ok(sequence.some((p) => Math.abs(p.wave) > 0.21));
    assert.equal(reaction(kind, 2.4).active, 0);
  }
  assert.equal(beats.size, 6);
  assert.ok(reaction("late", 0.2).startle > reaction("split", 0.2).startle);
  assert.equal(reaction("sweep", 1.115).wink, 0.94);
});
test("le regard précède le menton, la brise varie et la réduction du mouvement reste prioritaire", () => {
  const scan = (fps) => {
    const step = presence(0);
    const frames = [];
    for (let i = 0; i < fps * 16; i++) frames.push(step(i / fps, 1 / fps, rest, 0));
    const first = (k) => frames.findIndex((f) => f[k] > 0.46) / fps;
    assert.ok(first("turn") > first("vision") && first("turn") - first("vision") < 0.28);
    assert.ok(Math.max(...frames.map((f) => f.air)) > 1.3);
    assert.ok(Math.min(...frames.map((f) => f.air)) < -0.3);
    const stopped = step(16, 1 / fps, { ...rest, quiet: true, taunt: cue("sweep") }, 0);
    for (const k of ["air", "vision", "turn", "slow", "easeIn", "squint"])
      assert.equal(Math.abs(stopped[k]), 0);
    assert.equal(stopped.quip.active, 0);
    return first("turn");
  };
  assert.ok(Math.abs(scan(24) - scan(90)) < 0.055);
});
test("la planche sans WebGL couvre les 36 poses au repos et les 84 poses de chambrage", () => {
  const pick = stills();
  const frames = new Set();
  for (let i = 0; i < 80; i++) frames.add(pick(i / 8, undefined, false, 0));
  assert.equal(frames.size, 36);
  for (const [j, kind] of roles.entries()) {
    const q = cue(kind, j);
    let time = 10 + 3 * j;
    for (const t of [0, ...teaseTimes]) {
      for (const mouth of [0, 2, 5]) frames.add(pick(time + t, q, mouth !== 0, mouth));
    }
    assert.equal(pick(time + 2.35, q, true, 2), undefined);
  }
  assert.equal(frames.size, 120);
  assert.equal(Math.max(...frames), 119);
});
