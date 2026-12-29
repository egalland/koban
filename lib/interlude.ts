import type { Board } from "./types.ts";
import { lineKey, line, type Line } from "./lines.ts";

export const props = [
  "butterfly",
  "tea",
  "fan",
  "lens",
  "scroll",
  "drum",
  "clap",
  "beard",
  "katana",
  "kabuto",
  "oni",
  "kunai",
] as const;
export type Prop = (typeof props)[number];
export type Interlude = { prop: Prop; phase: "think" | "bet"; delay: number };

// Use the question as printed. Never inspect a candidate, the solution,
// the distribution of coins or the fact that appears after the reveal.
export function subject(theme: string, text: string): Prop {
  const cue = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (/\b(the|matcha|cafe|boisson|soupe|degust\w*|tasse|eau chaude)\b/.test(cue)) return "tea";
  if (/samourai|shogun|duel|escrime|sabre|lame|forgeron|levee du siege/.test(cue)) return "katana";
  if (/casque|empereur|bataille|armure|guerrier|souverain|chateau japonais/.test(cue)) return "kabuto";
  if (
    /folklore|legende|mytholog|demon|monstre|masque|theatre|shakespeare|kabuki|moliere|l[’']avare|hamlet/.test(
      cue,
    )
  )
    return "oni";
  if (/ninja|lancer|grande vitesse|acrobate|fleche|projectile/.test(cue)) return "kunai";
  if (/insecte|aile|papillon|fleur|abeille|pollen|chenille/.test(cue)) return "butterfly";
  if (/\b(cine\w*|film\w*|tournage|acteur\w*|actrice\w*|realisateur\w*|oscar\w*)\b/.test(cue)) return "clap";
  if (
    /\b(orchestre|percussion\w*|instrument\w*|rythme|chanson\w*|musique|shamisen|guitare|piano)\b/.test(cue)
  )
    return "drum";
  if (/\b(science\w*|atome\w*|microsco\w*|planete\w*|chimique|astronome|observ\w*)\b/.test(cue))
    return "lens";
  if (/\b(poeme|roman|auteur|livre|carte|texte|traite|ecri\w*|capitale|siecle)\b/.test(cue)) return "scroll";
  if (/chaleur|chaud|danse|\bvent\b|soleil/.test(cue)) return "fan";
  const directions: Record<string, Prop> = {
    Japon: "fan",
    Nature: "butterfly",
    Cinéma: "clap",
    Histoire: "scroll",
    Géographie: "scroll",
    Sciences: "lens",
    Sports: "drum",
    Arts: "fan",
    Cuisine: "tea",
    Musique: "drum",
  };
  return directions[theme] ?? "beard";
}
// Accessories that fit each subject. Weights express how often an object
// belongs in the scene, without reserving any slot for the first question.
type Weights = Partial<Record<Prop, number>>;
const propsByTheme: Record<string, Weights> = {
  Cinéma: { clap: 14, oni: 2, lens: 1 },
  Musique: { drum: 12, fan: 2, scroll: 1 },
  Sciences: { lens: 12, scroll: 2, butterfly: 1 },
  Nature: { butterfly: 8, lens: 5, fan: 2 },
  Histoire: { kabuto: 6, katana: 5, scroll: 6 },
  Géographie: { scroll: 6, lens: 6, fan: 3 },
  Japon: { katana: 5, kabuto: 4, kunai: 4, oni: 4, fan: 3, scroll: 1 },
  Arts: { oni: 4, fan: 4, scroll: 3, lens: 2, butterfly: 1 },
  Sports: { drum: 5, kunai: 4, kabuto: 3, katana: 2, fan: 2 },
  Cuisine: { fan: 5, lens: 4, beard: 2 },
};
const principal: Record<string, Prop> = {
  Cinéma: "clap",
  Musique: "drum",
  Sciences: "lens",
  Nature: "butterfly",
  Cuisine: "tea",
};
export type Episode = Pick<Board, "round" | "show" | "n" | "theme" | "question" | "readFor"> & {
  order?: number;
  elapsed?: number;
  recent?: readonly Prop[];
  hadTea?: boolean;
};
export function episodeOf(
  { round, show, n, theme, question, history, phase, since, readFor }: Board,
  now?: number,
): Episode {
  const elapsed =
    now !== undefined && (phase === "theme" || phase === "think" || phase === "bet")
      ? Math.max(0, (now - since) / 1000)
      : undefined;
  return {
    round,
    show,
    n,
    theme,
    question,
    readFor,
    order: history.length + 1,
    elapsed,
    recent: history.at(-1)?.acts,
    hadTea: history.slice(-2).some((r) => r.acts?.includes("tea")),
  };
}
// Fresh UUIDs are drawn by the game server for every show and round.
// Give each decision its own stream, shared by every seat and reconnect.
// The only question inputs are the theme and the public wording.
function draw(e: Episode, beat: string) {
  const seed = [e.show, e.round, e.order ?? e.n, e.theme, e.question, beat].join("/");
  let x = parseInt(lineKey(seed), 36);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function select(e: Episode, beat: string, weights: Weights, omit?: Prop): Prop | undefined {
  const items = props.filter((p) => p !== omit && (weights[p] ?? 0) > 0);
  const fresh = items.filter((p) => !e.recent?.includes(p));
  const options = fresh.length ? fresh : items;
  const total = options.reduce((sum, p) => sum + weights[p]!, 0);
  let roll = draw(e, beat) * total;
  for (const p of options) {
    roll -= weights[p]!;
    if (roll < 0) return p;
  }
}
function cast(e: Episode) {
  const cue = subject(e.theme, e.question);
  const specific = subject("", e.question);
  const weights: Weights = { ...(propsByTheme[e.theme] ?? { beard: 1, fan: 1 }) };
  // Give an explicit reference (a duel, a movie, a play...) extra weight.
  // Leave the tea for a silent moment during the bets.
  if (specific !== "beard" && specific !== "tea") weights[specific] = (weights[specific] ?? 0) + 14;
  const accent = principal[e.theme] ?? cue;
  return { weights, accent };
}
function ready(e: Episode) {
  return !!e.round && !!e.theme && !!e.question && e.n >= 1 && e.n <= 8;
}
export function programme(e: Episode): Interlude | undefined {
  if (!ready(e)) return;
  const { weights } = cast(e);
  // On some questions he simply reads before picking up the prop during
  // the bets. There is no reveal, or guess, during the vote itself.
  if (e.n !== 8 && !principal[e.theme] && draw(e, "silence") < 0.105) return;
  // The final has no interlude after the question. Give its only slot
  // to the clapperboard if the players have picked cinema.
  const prop = e.n === 8 && e.theme === "Cinéma" ? "clap" : select(e, "lecture", weights);
  if (!prop) return;
  const delay = prop === "scroll" ? 0 : 0.16 + Math.floor(draw(e, "départ") * 57) / 100;
  return { prop, phase: "think", delay };
}
// If the host presses "Miser maintenant" mid-reach, keep the same physical
// clock through the cut. In particular a clap must actually close before
// he puts it back. The player's clock still begins immediately.
export function continuing(e: Episode) {
  if (e.readFor === undefined || e.readFor > 6.48) return;
  const plan = programme(e);
  if (plan && plan.prop !== "scroll" && e.readFor < plan.delay + 5.52) return plan;
}
export function wagerScene(e: Episode): Interlude | undefined {
  if (!ready(e) || e.n === 8) return;
  const { weights, accent } = cast(e);
  const lead = programme(e)?.prop;
  const fresh = accent !== lead && !e.recent?.includes(accent);
  const extra = draw(e, "pause");
  let prop: Prop | undefined;
  // A cinema round always gets a slate, but it can be at the start of
  // filming or after the question. Other motifs leave room for rests.
  if (e.theme === "Cinéma" && lead !== "clap") prop = "clap";
  else if (accent === "tea" && !e.hadTea && lead !== "scroll" && extra < 0.79) prop = "tea";
  else if (fresh && accent !== "tea" && accent !== "scroll" && extra < 0.65) prop = accent;
  else if (!lead || extra < 0.39) {
    const choices: Weights = { ...weights, beard: 3, fan: Math.max(2, weights.fan ?? 0) };
    // A scroll is reserved for the spoken question. No automatic
    // scroll-to-tea pairing, and no cup on two successive questions.
    delete choices.scroll;
    if (!e.hadTea && lead !== "scroll") choices.tea = 5;
    prop = select(e, "contrepoint", choices, lead);
  }
  if (!prop || prop === lead) return;
  const carry = continuing(e);
  const delay = 2.76 + Math.floor(draw(e, "attente") * 546) / 100;
  const room = carry ? Math.max(0, 12.12 + carry.delay - (e.readFor ?? 0)) : 0;
  return { prop, phase: "bet", delay: Math.max(delay, room) };
}
// A silent bit of business in the gap between the wagers. Use the same
// draw for the whole room, independently of the answer and prop choices.
export function moustacheBeat(e: Episode, plan?: Interlude) {
  if (!ready(e) || e.n === 8 || plan?.prop === "beard" || programme(e)?.prop === "beard") return Infinity;
  if (draw(e, "moustache") >= 0.35) return Infinity;
  return (plan ? plan.delay + 12.45 : 4.15) + 2.45 * draw(e, "boucle");
}

export function roundActs(board: Board): Prop[] {
  const e = episodeOf(board);
  return [programme(e)?.prop, wagerScene(e)?.prop].filter((p): p is Prop => p !== undefined);
}
const smooth = (v: number) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
};
export const duration = 7.24;
// The hand deposits the real coin, withdraws below the frame, brings the prop
// up for its little routine, then goes back for the coin in reverse order.
export function blocking(age: number) {
  const t = Math.min(age, duration - age);
  const lower = smooth((t - 0.03) / 0.845);
  const release = smooth((t - 0.908) / 0.306);
  const retreat = smooth((t - 1.08) / 0.53);
  const show = smooth((t - 1.71) / 0.73);
  const play = smooth((t - 2.327) / 0.584);
  const focus = smooth((t - 0.19) / 0.44) * (1 - smooth((t - 1.22) / 0.48));
  return {
    age,
    lower,
    release,
    retreat,
    show,
    play,
    focus,
    placed: t >= 0.88,
    holdingProp: t >= 1.64,
    stand: smooth(t / 0.493),
    elapsed: age - 2.15,
  };
}
// La scène ne doit jamais couvrir une lecture. Les apartés sont courts,
// occasionnels et désactivés avec les réactions.
export const asides: Record<Prop, string> = {
  butterfly: "Oh ! Une spectatrice clandestine…",
  tea: "Je m’accorde une gorgée.",
  fan: "Il fait chaud, tout à coup…",
  lens: "Ça grossit tout, sauf les gains !",
  scroll: "Ah… J’ai pris la carte à l’envers !",
  drum: "Du rythme, mes amis !",
  clap: "Silence sur le plateau…",
  beard: "Attendez… Je consulte ma barbe.",
  katana: "Mon katana ? Un coupe-papier !",
  kabuto: "Encore un casque trop petit !",
  oni: "Bouh ! Alors, on a peur ?",
  kunai: "Un petit tour de passe-passe !",
};
// Each prop has three takes. Use the same draw for the text and voice
// in the room. One possible opening for an aside in the entire round.
export const propLines: Record<Prop, readonly [string, string]> = {
  butterfly: ["Chut… Elle vient miser !", "Elle hésite, elle aussi !"],
  tea: ["Mon thé refroidit !", "Sans sucre, merci !"],
  fan: ["Quel suspense… J’ai chaud !", "Je brasse de l’air, moi aussi."],
  lens: ["Qui tremble, là ?", "Tiens… Un doute !"],
  scroll: ["Ah ! C’est mon écriture !", "La question aussi a des plis."],
  drum: ["C’est ton cœur ou mon tambour ?", "En mesure, les amis !"],
  clap: ["On la garde, celle-là !", "Même scène, avec du cran !"],
  beard: ["Un instant… Elle réfléchit.", "Encore un nœud !"],
  katana: ["Je tranche ? À toi de voir !", "Ma lame hésite moins !"],
  kabuto: ["J’ai la grosse tête ?", "Ça protège des mauvaises idées ?"],
  oni: ["Tu préférais ma tête ?", "C’est mon beau profil !"],
  kunai: ["Je vise… Enfin, j’essaie !", "Il pique un peu, celui-là !"],
};
export function asideFor(episode: Episode, phase: Interlude["phase"] = "bet"): Line[] {
  if (episode.n === 8 || !ready(episode)) return [];
  const first = programme(episode),
    last = wagerScene(episode);
  const moment = draw(episode, "mot");
  const scene = last && moment < 0.27 ? last : first && moment > 0.69 ? first : undefined;
  if (scene?.phase !== phase) return [];
  return [comment(scene.prop, Math.floor(draw(episode, "prise") * 3))];
}
// The cup needs a clear pause before it touches the lips.
export const asideDelay = (prop: Prop) =>
  prop === "beard" || prop === "butterfly" ? 1.97 : prop === "tea" ? 2.06 : prop === "clap" ? 3.023 : 3.571;
export function comment(prop: Prop, variant = 0): Line {
  return {
    ...line(
      variant === 0 ? asides[prop] : (propLines[prop][variant - 1] ?? asides[prop]),
      1,
      0.93,
      168,
      prop === "butterfly" ? "wonder" : prop === "drum" ? "rally" : prop === "beard" ? "murmur" : "aside",
    ),
    extra: true,
  };
}
