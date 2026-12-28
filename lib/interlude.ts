import type { Board } from "./types.ts";
import { lineKey, line, mise, type Line } from "./lines.ts";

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
  if (/\b(the|cafe|boisson|soupe|degust\w*|tasse|eau chaude)\b/.test(cue)) return "tea";
  if (/samourai|shogun|escrime|sabre|lame|forgeron|levee du siege/.test(cue)) return "katana";
  if (/casque|empereur|bataille|armure|guerrier|souverain|chateau japonais/.test(cue)) return "kabuto";
  if (/folklore|legende|mytholog|demon|monstre|masque|theatre|moliere|l[’']avare|hamlet/.test(cue))
    return "oni";
  if (/ninja|lancer|vitesse|acrobate|fleche|projectile/.test(cue)) return "kunai";
  if (/insecte|aile|papillon|fleur|abeille|pollen|chenille/.test(cue)) return "butterfly";
  if (/\b(cine\w*|film\w*|tournage|acteur|actrice|oscar\w*)\b/.test(cue)) return "clap";
  if (/\b(orchestre|percussion\w*|instrument\w*|rythme|chanson\w*|musique)\b/.test(cue)) return "drum";
  if (/\b(science\w*|atome\w*|microsco\w*|planete\w*|chimique|astronome|observ\w*)\b/.test(cue))
    return "lens";
  if (/\b(poeme|roman|auteur|livre|carte|texte|traite|ecri\w*|capitale|siecle)\b/.test(cue)) return "scroll";
  if (/chaleur|chaud|danse|vent\b|soleil/.test(cue)) return "fan";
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
export type Episode = Pick<Board, "round" | "show" | "n" | "theme" | "question"> & {
  order?: number;
  elapsed?: number;
};
export function episodeOf(
  { round, show, n, theme, question, history, phase, since }: Board,
  now?: number,
): Episode {
  const elapsed =
    now !== undefined && (phase === "theme" || phase === "think" || phase === "bet")
      ? Math.max(0, (now - since) / 1000)
      : undefined;
  return { round, show, n, theme, question, order: history.length + 1, elapsed };
}
// The same draw for the whole room, including a player joining mid-line.
// It only uses the public episode. A skipped round does not spend a gesture.
const draw = (e: Episode, beat: string) =>
  parseInt(lineKey([beat, e.show || e.round, e.order || e.n].join("/")), 36);
export function preparing(e: Episode) {
  return !!e.round && ((e.order || e.n) === 1 || e.n === 8 || draw(e, "papier") % 10 < 4);
}
export function programme(e: Episode): Interlude | undefined {
  if (!e.round || e.n < 1 || e.n > 8) return;
  if (preparing(e)) return { prop: "scroll", phase: "think", delay: 0 };
  if (!e.theme || !e.question) return;
  const prop = subject(e.theme, e.question);
  if (prop === "scroll") return { prop, phase: "think", delay: 0 };
  // Leave rests between the larger acts. A cup never competes with the question.
  if (prop === "tea" || prop === "beard" || draw(e, "sujet") % 10 < 4) return;
  return { prop, phase: "think", delay: 0.26 + (draw(e, "entrée") % 68) / 100 };
}

export function wagerScene(e: Episode): Interlude | undefined {
  if (!e.round || !e.theme || !e.question || e.n < 1 || e.n >= 8) return;
  const turn = e.order || e.n;
  const subjectProp = subject(e.theme, e.question);
  const recent = programme(e)?.prop;
  const ticket = draw(e, "pause");
  // A first bowl, then a different pause in each group of three rounds.
  // Leave the opening call and the last seconds entirely to the players.
  const interval = Math.floor(turn / 3);
  const visit = turn >= 3 && turn % 3 === draw({ ...e, order: 3 * interval }, "infusion") % 3;
  const tea = turn === 1 || visit || (subjectProp === "tea" && turn > 2 && ticket % 2 === 0);
  let prop: Prop;
  if (tea) prop = "tea";
  else if (subjectProp !== recent && subjectProp !== "tea" && ticket % 10 < 6) prop = subjectProp;
  else if (ticket % 10 === 9) prop = (["beard", "fan", "butterfly", "lens"] as const)[(ticket >>> 6) % 4];
  else return;
  if (prop === recent) return;
  const wait = turn === 1 ? 2.62 + ((ticket >>> 8) % 107) / 100 : 2.65 + ((ticket >>> 8) % 659) / 100;
  return { prop, phase: "bet", delay: wait };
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
export function asideFor(episode: Episode): Line[] {
  if (episode.n === 8) return [];
  const sketch = wagerScene(episode);
  if (!sketch || draw(episode, "mot") % 4 !== 0 || (episode.order || episode.n) === 1) return [];
  return [comment(sketch.prop)];
}
export const asideDelay = (prop: Prop) =>
  prop === "beard" || prop === "butterfly" ? 1.97 : prop === "tea" ? 2.06 : prop === "clap" ? 3.023 : 3.571;
export function comment(prop: Prop): Line {
  return {
    ...line(
      asides[prop],
      1,
      0.93,
      168,
      prop === "butterfly" ? "wonder" : prop === "drum" ? "rally" : prop === "beard" ? "murmur" : "aside",
    ),
    extra: true,
  };
}

// L'annonce dure 1,332 s à vitesse normale. Le petit commentaire se cale
// sur le geste. Genzō a le temps de finir sa phrase avant de boire.
export function openingBets(episode: Episode, speed: number, reactions: boolean): Line[] {
  const opening = mise(episode.n === 8);
  const scene = wagerScene(episode);
  const aside = reactions ? asideFor(episode) : [];
  if (!scene || !aside.length) return opening;
  const offset = asideDelay(scene.prop);
  const gap = Math.max(150, Math.round(1000 * ((scene.delay + offset) * speed - 1.332)));
  return [{ ...opening[0], gap }, ...aside];
}
