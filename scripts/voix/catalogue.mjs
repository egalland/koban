import { questions } from "../../lib/questions.ts";
import {
  intro,
  solution,
  cash,
  lineKey,
  welcome,
  lobby,
  mise,
  hurry,
  suspense,
  either,
} from "../../lib/lines.ts";
import { readFileSync } from "node:fs";
// All game utterances, with timing hints for the embedded French voice.
const lines = new Map();
const add = (text, part = "dojo", style = "announce") => {
  if (lines.has(text)) return;
  const key = lineKey(text);
  if ([...lines.values()].some((e) => e.key === key))
    throw Error("Deux répliques portent le même identifiant.");
  lines.set(text, { text, key, part, style });
};
for (const l of [...welcome, ...lobby, ...mise(false), ...mise(true), ...hurry, ...suspense, either])
  add(l.text);
for (let n = 1; n <= 8; n++) add(intro(n));
for (let i = 0; i < 4; i++) add(solution(i));
for (const q of questions) add(q.theme);
for (const s of ["Tu conserves…", "Vous conservez…"]) add(s);
const source = readFileSync(new URL("../../lib/game.ts", import.meta.url), "utf-8");
for (const r of source.matchAll(/g\.quip\s*=([\s\S]*?);/g))
  for (const m of r[1].matchAll(/"([^"]+)"/g)) add(m[1], "repliques", "quip");
for (let n = 1; n <= 50; n++) {
  add(cash(n), "tresor", "cash");
  add(cash(2 * n), "tresor", "cash");
}
for (const [i, q] of questions.entries()) {
  const pack = "cartes-" + Math.floor(i / 4);
  add(q.text, pack, "question");
  for (const a of [...q.answers].sort()) add(a, pack, "option");
}
for (const [i, q] of questions.entries()) add(q.fact, "anecdotes-" + Math.floor(i / 10), "fact");
console.log(JSON.stringify([...lines.values()]));
