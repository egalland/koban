import { honours } from "../../lib/victory.ts";
import { curtainWords } from "../../lib/curtain.ts";
import { taunts } from "../../lib/banter.ts";
import { asides, propLines } from "../../lib/interlude.ts";
import { questions } from "../../lib/questions.ts";
import {
  intro,
  solution,
  cash,
  lineKey,
  welcome,
  reactions,
  lobby,
  mise,
  hurry,
  suspense,
  either,
} from "../../lib/lines.ts";
import { repliques } from "../../lib/repliques.ts";
import { readFileSync } from "node:fs";
const actor = JSON.parse(readFileSync(new URL("./maitre.json", import.meta.url), "utf8"));
// All game utterances, with timing hints for the embedded French voice.
const lines = new Map();
const add = (text, part = "dojo", style = "announce") => {
  if (lines.has(text)) return;
  const key = lineKey(text);
  if ([...lines.values()].some((e) => e.key === key))
    throw Error("Deux répliques portent le même identifiant.");
  lines.set(text, { text, key, part: actor[key] ? "maitre" : part, style: actor[key] ? "actor" : style });
};
for (const l of [
  ...welcome,
  ...Object.values(reactions),
  ...lobby,
  ...mise(false),
  ...mise(true),
  ...hurry,
  ...suspense,
  either,
])
  add(l.text);
for (let n = 1; n <= 8; n++) add(intro(n));
for (let i = 0; i < 4; i++) add(solution(i));
for (const q of questions) add(q.theme);
for (const s of ["Tu conserves…", "Vous conservez…"]) add(s);
for (const [i, text] of Object.values(repliques).flat().entries()) {
  const part = Math.floor(i / 12);
  add(text, part ? "repliques-" + part : "repliques", "quip");
}
for (const text of Object.values(asides)) add(text, "apartes", "quip");
for (const text of Object.values(propLines).flat()) add(text, "accessoires", "quip");
for (const text of Object.values(taunts).flat()) add(text, "chambrage", "quip");
for (const text of Object.values(curtainWords).flat()) add(text, "trappes", "quip");
for (const text of Object.values(honours).flat()) add(text, "victoires", "quip");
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
// L’ordre de lecture des annonces varie. Les prises déjà montées restent dans
// l’ordre de leurs positions en octets, même si une réplique change de scène.
const catalogue = [...lines.values()];
const recorded = catalogue
  .filter((l) => l.style === "actor")
  .sort((a, b) => actor[a.key][0] - actor[b.key][0]);
console.log(JSON.stringify([...recorded, ...catalogue.filter((l) => l.style !== "actor")]));
