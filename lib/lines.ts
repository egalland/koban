import { curtainRise, proclamation } from "./victory.ts";
import { intonation } from "./curtain.ts";
import type { Board } from "./types.ts";
import { amount } from "./types.ts";

export type Acting =
  | "salute"
  | "present"
  | "coin"
  | "aside"
  | "challenge"
  | "laugh"
  | "cough"
  | "murmur"
  | "approve"
  | "wonder"
  | "sigh"
  | "rally"
  | "question"
  | "choice"
  | "secret"
  | "announce"
  | "explain";
export type Performance = { act: Acting; progress: number; energy: number; target?: number };
export type Line = {
  text: string;
  speed: number;
  pitch: number;
  gap: number;
  act: Acting;
  extra?: boolean;
  delay?: number;
  target?: number;
};
export function line(text: string, speed = 1, pitch = 0.91, gap = 210, act: Acting = "explain"): Line {
  return { text, speed, pitch, gap, act };
}
function reaction(text: string, act: Acting, gap = 202): Line {
  return { ...line(text, 1, 0.93, gap, act), extra: true };
}
// Les sons joués sont de vraies prises. Les indications scéniques ne partent
// jamais dans la synthèse vocale de l'appareil.
export const reactions = {
  rire: reaction("Ha ha ha !", "laugh", 198),
  ricanement: reaction("Hé hé…", "laugh"),
  malice: reaction("Ho ho…", "laugh", 180),
  gorge: reaction("Hum, hum…", "cough", 188),
  toux: reaction("Petite toux", "cough", 140),
  pardon: reaction("Excusez-moi.", "salute", 230),
  question: reaction("Mmh ?", "murmur"),
  naruhodo: reaction("Naruhodo…", "approve"),
  yosh: reaction("Yosh !", "rally", 166),
  recul: reaction("Yare yare…", "sigh"),
  surprise: reaction("Oh !", "wonder", 186),
  bravo: reaction("Bravo !", "rally"),
};
export const welcome = [
  line("Bienvenue au dojo.", 1, 0.9, 125, "salute"),
  line("On me nomme Maître Genzō.", 0.998, 0.88, 155, "present"),
  line("Huit questions pour sauver ton or.", 1, 0.94, 250, "coin"),
  line("Enfin…", 0.99, 0.89, 118, "aside"),
  line("Si tu en es capable !", 1.01, 0.96, 122, "challenge"),
  reactions.rire,
];
// Depuis les réglages, on peut découvrir le doublage sans connaître le résultat d’une manche.
export const encores: Line[][] = [
  [reactions.rire],
  [reactions.toux, reactions.pardon],
  [reactions.yosh],
  [reactions.question, reactions.naruhodo],
  [reactions.recul, reactions.malice],
  [reactions.surprise, reactions.bravo],
  [reactions.ricanement, reactions.gorge],
];
export const lobby = [
  line("Le dojo est ouvert.", 0.99, 0.92, 266, "salute"),
  line("Réunis ton équipe. Je prépare les trappes.", 1.01, 0.92, 224, "challenge"),
];
export const mise = (last: boolean) => [
  line(last ? "Une seule réponse. Tout, ou rien !" : "À vous de miser !", 1.036, 0.96, 165, "rally"),
];
export const hurry = [line("Cinq secondes !", 1.055, 1.02, 120, "rally")];
export const suspense = [line("La bonne réponse est…", 1.075, 0.84, 450, "secret")];
export const finale = "La finale !";
export const intro = (n: number) => (n === 8 ? finale : "Question numéro " + n + ".");
export const solution = (i: number) => "La réponse " + String.fromCharCode(65 + i) + " !";
export const cash = (n: number) => amount(n) + " kōbans !";
export const either = line("Ou bien…", 0.98, 0.86, 72, "aside");
// Côté du plateau que regarde Genzō. Toutes les options sont traitées à égalité.
function lookAt(phrase: Line, index: number, count: number): Line {
  return { ...phrase, target: index / Math.max(1, count - 1) };
}
function choices(options: string[]): Line[] {
  return options.flatMap((o, i) =>
    i === options.length - 1
      ? [either, lookAt(line(o, 1.012, 0.87, 150, "choice"), i, options.length)]
      : [lookAt(line(o, 1.033, 0.97, 112, "choice"), i, options.length)],
  );
}
// Aucune donnée de la partie en cours dans cet essai accessible depuis l’accueil.
export const quizPreview: Line[] = [
  line(intro(1), 1.01, 0.91, 220, "present"),
  lookAt(line("Japon", 0.96, 0.98, 195, "choice"), 0, 2),
  either,
  lookAt(line("Nature", 0.95, 0.86, 365, "choice"), 1, 2),
  line("Quelle est la capitale du Japon ?", 1.027, 0.94, 232, "question"),
  ...choices(["Kyoto", "Nara", "Osaka", "Tokyo"]),
  ...mise(false),
  ...suspense,
  lookAt(line(solution(3), 1.035, 0.96, 128, "announce"), 3, 4),
  line("Tokyo", 0.976, 0.96, 306, "approve"),
  reactions.yosh,
];

export function lineKey(text: string) {
  let id = 2166136261;
  for (const c of new TextEncoder().encode(text)) id = Math.imul(id ^ c, 16777619);
  return (id >>> 0).toString(36);
}

export function reading(g: Board, solo: boolean, perform = true): Line[] {
  if (g.phase === "lobby") return lobby;
  if (g.phase === "theme")
    return [
      line(intro(g.n), 1.01, 0.91, 220, g.n === 8 ? "rally" : "present"),
      line(g.quip, 1.02, 0.96, 238, /pièce|\bor\b|coffre|trésor/i.test(g.quip) ? "coin" : "challenge"),
      lookAt(line(g.themes[0], 0.96, 0.98, 195, "choice"), 0, 2),
      either,
      lookAt(line(g.themes[1], 0.95, 0.86, 182, "choice"), 1, 2),
    ];
  if (g.phase === "suspense") return suspense;
  if (g.phase === "think" || g.phase === "bet")
    return [line(g.question, 1.027, 0.94, 232, "question"), ...choices(g.options)];
  if (g.phase === "end" && g.won > 0) {
    // Finish “La bonne réponse est…” over the open doors. The call
    // starts with the title or just after a long name, never over it.
    const answer = lookAt(line(g.options[g.correct], 1, 0.96, 173, "approve"), g.correct, g.options.length);
    return [
      ...(perform ? [answer] : []),
      { ...line(proclamation(g), 1, 0.96, 330, "rally"), delay: perform ? curtainRise : 0 },
      line(solo ? "Tu conserves…" : "Vous conservez…", 1, 0.87, 95, "aside"),
      line(cash(g.won), 0.99, 0.9, 370, "coin"),
      line(g.fact, 1.049, 0.88, 188, "explain"),
    ];
  }
  // Only the optional line is timed to the fall. The actual answer,
  // amount and fact are always read, even when reactions are off.
  const cue = g.curtain;
  return [
    ...(cue && g.quip && perform
      ? [{ ...reaction(g.quip, intonation[cue.kind], 175), delay: 1000 * cue.impact }]
      : []),
    lookAt(line(solution(g.correct), 1.035, 0.96, 128, "announce"), g.correct, g.options.length),
    line(g.options[g.correct], 0.976, 0.96, 306, "approve"),
    ...(!cue && g.quip && perform ? [reaction(g.quip, g.won ? "present" : "sigh")] : []),
    ...(g.won
      ? [
          line(solo ? "Tu conserves…" : "Vous conservez…", 1, 0.87, 95, "aside"),
          line(cash(g.won), 0.99, 0.9, 375, "coin"),
        ]
      : []),
    line(g.fact, 1.049, 0.88, 188, "explain"),
  ];
}
