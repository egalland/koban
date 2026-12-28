import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bank, sampleRate } from "../lib/foley-bank.ts";
import { foleyTrack } from "../lib/foley.ts";
import { gestures } from "../lib/gesture.ts";
import { programme, wagerScene, props, asideFor, comment } from "../lib/interlude.ts";
import {
  readingBeat,
  readingTime,
  timeOfBeat,
  swordFrame,
  scoreTime,
  drumRolls,
  drumStep,
  drumMotion,
  bladeLength,
  bend,
  guard,
} from "../lib/stagecraft.ts";
const themes = {
  clap: "Cinéma",
  drum: "Musique",
  katana: "Japon",
  kunai: "Japon",
  kabuto: "Japon",
  oni: "Japon",
  fan: "Arts",
  beard: "Cuisine",
  tea: "Cuisine",
  butterfly: "Nature",
  scroll: "Histoire",
  lens: "Sciences",
};
function sceneFor(prop, take, bet = prop === "tea") {
  const pick = bet ? wagerScene : programme,
    phase = bet ? "bet" : "think";
  for (let i = 0; i < 2000; i++) {
    const e = {
      n: 1,
      theme: themes[prop],
      question: "Vous avez trouvé ?",
      round: "lame-" + i,
      show: "lanterne",
    };
    if (pick(e)?.prop !== prop) continue;
    if (take === undefined || asideFor(e, phase)[0]?.text === comment(prop, take).text) return e;
  }
  throw Error("Introuvable " + prop);
}
function play(
  e,
  fps = 60,
  { bet = false, span = 14, early, quiet = false, busy = false, skip, late = 0, tease = false } = {},
) {
  const move = gestures(0.43);
  let step,
    sounds = [],
    lines = [];
  const onSound = (name, volume, pitch, ahead = 0) => sounds.push({ name, volume, pitch, t: step, ahead });
  const onRemark = (line) => {
    lines.push({ text: line.text, t: step });
    return true;
  };
  const state = { talking: busy, quiet, mood: 0, onSound, onRemark };
  for (let i = 0; i <= fps * (span - late); i++) {
    const t = i / fps + late,
      second = bet || t >= early;
    if (skip && t > skip[0] && t < skip[1]) continue;
    const episode = second ? { ...e, readFor: early ?? 12, elapsed: t - (early ?? 0) } : { ...e, elapsed: t };
    const phase = second ? "bet" : "think";
    step = t;
    const frame = move(t, { ...state, phase, episode, taunt: tease ? { kind: "all" } : undefined });
    for (const last of sounds) {
      if (last.t !== t) continue;
      const reading = last.ahead ? readingBeat(timeOfBeat(frame.reading) + last.ahead) : frame.reading;
      Object.assign(last, {
        age: last.ahead ? readingTime(reading) : frame.age,
        reading,
        sip: frame.sip,
        prop: frame.prop,
      });
    }
  }
  return { sounds, lines };
}
test("les 23 bruitages mono sont audibles, sans écrêtage, indexés en échantillons et séparés par un retour au silence", () => {
  const data = readFileSync(new URL("../public/sons/objets.wav", import.meta.url));
  assert.equal(data.toString("ascii", 0, 4), "RIFF");
  assert.equal(data.toString("ascii", 8, 12), "WAVE");
  assert.equal(data.readUInt16LE(20), 1);
  assert.equal(data.readUInt16LE(22), 1);
  assert.equal(data.readUInt32LE(24), sampleRate);
  assert.equal(data.readUInt16LE(34), 16);
  assert.equal(Object.keys(bank).length, 23);
  let tail = 0;
  for (const [name, [start, length]] of Object.entries(bank)) {
    assert.equal(start, tail);
    const get = (i) => Math.abs(data.readInt16LE(44 + 2 * (start + i)));
    let peak = 0,
      loud = 0;
    for (let i = 0; i < length; i++) {
      const v = get(i);
      peak = Math.max(peak, v);
      if (v > 1000) loud++;
    }
    assert.ok(get(0) < 100 && get(length - 1) < 100, name);
    assert.ok(peak > 4000 && peak < 30000 && loud > 300, name);
    tail += length;
  }
  assert.equal(tail * 2 + 44, data.length);
  assert.equal(tail * 2, data.readUInt32LE(40));
});
const cues = {
  clap: "wheel clap clac wood",
  drum: "wheel don ka don don ka don wood",
  katana: "wheel draw swing sheath wood",
  kunai: "wheel steel swing wood",
  scroll: "scroll roll wood",
  tea: "wheel cup sip cup",
  oni: "wheel mask wind wood",
  kabuto: "wheel armor mask armor",
  butterfly: "wings wings",
  beard: "brush",
  lens: "wheel glass wood",
  fan: "wheel fan wind wood",
};
test("chaque accessoire donne les mêmes attaques à 15, 30, 60 ou 144 images par seconde", () => {
  const seen = new Set(["coin", "catch"]);
  for (const prop of props) {
    const e = sceneFor(prop),
      bet = prop === "tea";
    for (const fps of [15, 30, 60, 144]) {
      const { sounds } = play(e, fps, { bet, span: bet ? 21 : 13 });
      assert.equal(sounds.map((s) => s.name).join(" "), cues[prop], prop + "/" + fps);
      for (const s of sounds) {
        assert.equal(s.prop, prop);
        assert.ok(s.volume > 0 && s.volume <= 1 && s.pitch > 0.66 && s.pitch < 1.5);
        seen.add(s.name);
        if (s.name === "sip") assert.ok(s.sip >= 0.81 && s.t > wagerScene(e).delay + 4.59);
      }
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(bank)));
});
test("le claquement précède de peu le contact et le tambour alterne trois coups sur chaque figure", () => {
  const { sounds } = play(sceneFor("clap"));
  for (const [name, at] of [
    ["clap", 5.43],
    ["clac", 8.92],
  ]) {
    const { reading } = sounds.find((s) => s.name === name);
    assert.ok(at >= reading && at - reading < 0.132);
  }
  const beats = play(sceneFor("drum")).sounds.filter((s) => s.name === "don" || s.name === "ka");
  for (let i = 0; i < beats.length; i++) {
    const strike = drumRolls[Math.floor(i / 3)] + (i % 3) * drumStep;
    assert.ok(strike >= beats[i].reading && strike - beats[i].reading < 0.061);
    const m = drumMotion(0, strike);
    assert.equal(m.strength, 1);
    assert.ok(Math.abs(Math.cos(m.spin - 0.924) - (i % 3 === 1 ? -1 : 1)) < 0.0001);
  }
});
test("le sabre pivote seulement hors du fourreau et les trois sons suivent ses trois mouvements", () => {
  for (const mode of [false, true]) {
    for (let i = 0; i < 600; i++) {
      const p = swordFrame(i / 100, mode);
      if (p.raise > 0) assert.equal(p.pull, 1);
      assert.equal(p.mouthX, bend * p.pull * p.pull);
      assert.equal(p.mouthY, guard + (bladeLength + 0.193) * p.pull);
      assert.equal(p.tangent, -Math.atan2(2 * bend * p.pull, bladeLength));
    }
  }
  const { sounds } = play(sceneFor("katana"));
  const frame = (name) => swordFrame(scoreTime(sounds.find((s) => s.name === name).age, "katana"), true);
  assert.ok(frame("draw").pull > 0 && frame("draw").pull < 0.25);
  assert.equal(frame("swing").pull, 1);
  assert.ok(frame("sheath").pull > 0 && frame("sheath").pull < 0.6);
});
test("un départ anticipé ne rejoue ni la rotation, ni la frappe, ni la phrase", () => {
  for (const prop of ["clap", "drum", "katana"]) {
    const e = sceneFor(prop, 1);
    for (const early of [0.35, 1.52, 2.1, 3.8, 5.1]) {
      const { sounds, lines } = play(e, 30, { early, span: 11.42 });
      assert.equal(
        sounds
          .filter((s) => s.t < 11.38)
          .map((s) => s.name)
          .join(" "),
        cues[prop],
      );
      assert.deepEqual(
        lines.map((l) => l.text),
        [comment(prop, 1).text],
      );
    }
  }
});
test("la reprise tardive, les animations réduites, les paroles et la validation ne provoquent aucun rattrapage", () => {
  const e = sceneFor("clap", 1);
  assert.equal(
    play(e, 30, { late: 7.3 })
      .sounds.map((s) => s.name)
      .join(" "),
    "clac wood",
  );
  assert.equal(
    play(e, 30, { skip: [3, 7] })
      .sounds.map((s) => s.name)
      .join(" "),
    "wheel clac wood",
  );
  assert.equal(play(e, 30, { late: 7.3 }).lines.length, 0);
  assert.deepEqual(play(e, 30, { quiet: true }), { sounds: [], lines: [] });
  assert.equal(play(e, 30, { busy: true }).lines.length, 0);
  assert.equal(play(e, 30, { tease: true }).lines.length, 0);
  assert.ok(
    !play(sceneFor("tea", 1), 30, { bet: true, busy: true, span: 21 }).sounds.some((s) => s.name === "sip"),
  );
  const move = gestures(0.43),
    heard = [];
  for (let i = 0; i < 600; i++)
    move(i / 60, {
      episode: e,
      mood: 0,
      quiet: false,
      talking: false,
      phase: i < 240 ? "think" : "suspense",
      onSound: (n) => heard.push(n),
    });
  assert.deepEqual(heard, ["wheel"]);
});
test("les trois répliques de chaque objet peuvent arriver, mais jamais deux par question ni en finale", () => {
  for (const prop of props) {
    for (let i = 0; i < 3; i++) {
      const e = sceneFor(prop, i),
        bet = prop === "tea";
      const { lines } = play(e, 20, { bet, span: bet ? 21 : 13 });
      assert.deepEqual(
        lines.map((l) => l.text),
        [comment(prop, i).text],
      );
      assert.equal(asideFor({ ...e, n: 8 }, "think").length + asideFor({ ...e, n: 8 }).length, 0);
    }
  }
  let count = 0;
  for (let i = 0; i < 600; i++) {
    const e = { n: 1, theme: "Cinéma", question: "Quel film ?", round: "a" + i, show: "lanterne" };
    const total = asideFor(e, "think").length + asideFor(e).length;
    assert.ok(total <= 1);
    count += total;
  }
  assert.ok(count > 130 && count < 350);
});
test("l’horloge ne refait pas un bruit après un décalage réseau ou la désactivation du son", () => {
  const track = foleyTrack(),
    heard = [];
  const frame = (reading, dt = 0.03, sound = true) =>
    track(
      { prop: "clap", reading, position: 5, sip: 0, unroll: 0 },
      dt,
      sound ? (n) => heard.push(n) : undefined,
    );
  frame(5.2);
  frame(5.31);
  frame(5.28);
  frame(5.37);
  frame(8.7, 1);
  frame(8.9, 0.09, false);
  frame(9);
  assert.deepEqual(heard, ["clap"]);
});

test("le kōban tinte au lancer et revient dans la main, avec arrêt dès le début de la partie", () => {
  for (const [interrupt, quiet, expected] of [
    [false, false, ["coin", "catch"]],
    [true, false, ["coin"]],
    [false, true, []],
  ]) {
    const step = gestures(0.43),
      heard = [];
    for (let i = 0; i < 150; i++) {
      const frame = step(i / 60, {
        phase: interrupt && i > 48 ? "theme" : "lobby",
        mood: 0,
        quiet,
        talking: false,
        tossId: 1,
        onSound: (name) => heard.push(name),
      });
      if (i === 41) assert.equal(frame.flight.height > 0.89, !quiet);
    }
    assert.deepEqual(heard, expected);
  }
});
test("une image lourde laisse de côté le coup passé et programme le suivant", () => {
  const track = foleyTrack(),
    heard = [];
  const step = (reading, dt) =>
    track({ prop: "drum", reading, position: 5, sip: 0, unroll: 0 }, dt, (name, _g, _p, ahead) =>
      heard.push({ name, ahead }),
    );
  step(4.5, 0.02);
  step(5.2, 0.46);
  assert.deepEqual(
    heard.map((h) => h.name),
    ["ka", "don"],
  );
  assert.equal(heard[0].ahead, 0);
  assert.ok(heard[1].ahead > 0.3 && heard[1].ahead < 0.4);
  step(8.7, 2);
  assert.deepEqual(
    heard.map((h) => h.name),
    ["ka", "don"],
  );
  assert.equal(heard[0].ahead, 0);
  assert.ok(heard[1].ahead > 0.3 && heard[1].ahead < 0.4);
});

test("le sous-titre peut bloquer le rendu pendant 367 ms sans décaler un battement déjà programmé", () => {
  const e = sceneFor("drum", 1);
  const delay = programme(e).delay;
  const beats = play(e, 30, { skip: [delay + 5.057, delay + 5.424] }).sounds.filter(
    (s) => s.name === "don" || s.name === "ka",
  );
  assert.equal(beats.length, 6);
  for (const [i, hit] of beats.entries()) {
    const at = timeOfBeat(drumRolls[Math.floor(i / 3)] + drumStep * (i % 3) - 0.06);
    assert.ok(Math.abs(hit.t + hit.ahead - delay - at) < 0.001);
    assert.ok(hit.ahead <= 0.4);
  }
});
