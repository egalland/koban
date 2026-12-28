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
  line("Bienvenue au dojo.", 1, 0.9, 270, "salute"),
  line("On me nomme Maître Genzō.", 0.998, 0.88, 270, "present"),
  line("Huit questions pour sauver ton or.", 1, 0.94, 376, "coin"),
  line("Enfin…", 0.99, 0.89, 293, "aside"),
  line("Si tu en es capable !", 1.01, 0.96, 298, "challenge"),
  reactions.rire,
  reactions.gorge,
  reactions.yosh,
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
  line(last ? "Une seule réponse. Tout, ou rien !" : "À vous de miser !", 1.036, 0.96, 165, "coin"),
];
export const hurry = [line("Cinq secondes !", 1.055, 1.02, 120, "rally")];
export const suspense = [line("La bonne réponse est…", 1.075, 0.84, 450, "secret")];
export const finale = "La finale !";
export const intro = (n: number) => (n === 8 ? finale : "Question numéro " + n + ".");
export const solution = (i: number) => "La réponse " + String.fromCharCode(65 + i) + " !";
export const cash = (n: number) => amount(n) + " kōbans !";
export const either = line("Ou bien…", 0.98, 0.86, 101, "aside");
// Côté du plateau que regarde Genzō. Toutes les options sont traitées à égalité.
function pointAt(phrase: Line, index: number, count: number): Line {
  return { ...phrase, target: index / Math.max(1, count - 1) };
}
function choices(options: string[]): Line[] {
  return options.flatMap((o, i) =>
    i === options.length - 1
      ? [either, pointAt(line(o, 1.012, 0.87, 150, "choice"), i, options.length)]
      : [pointAt(line(o, 1.033, 0.97, 108, "choice"), i, options.length)],
  );
}
// Aucune donnée de la partie en cours dans cet essai accessible depuis l’accueil.
export const quizPreview: Line[] = [
  line(intro(1), 1.01, 0.91, 220, "present"),
  pointAt(line("Japon", 0.96, 0.98, 195, "choice"), 0, 2),
  either,
  pointAt(line("Nature", 0.95, 0.86, 365, "choice"), 1, 2),
  line("Quelle est la capitale du Japon ?", 1.027, 0.94, 232, "question"),
  ...choices(["Kyoto", "Nara", "Osaka", "Tokyo"]),
  ...mise(false),
  ...suspense,
  pointAt(line(solution(3), 1.035, 0.96, 128, "announce"), 3, 4),
  line("Tokyo", 0.976, 0.96, 306, "approve"),
  reactions.yosh,
];

export function lineKey(text: string) {
  let id = 2166136261;
  for (const c of new TextEncoder().encode(text)) id = Math.imul(id ^ c, 16777619);
  return (id >>> 0).toString(36);
}

// Un jeu de scène commun à tout le salon, sans bavardage sur les choix ni le chrono.
function response(g: Board): Line[] {
  const seed = parseInt(lineKey(g.round), 36);
  if (!g.won) {
    if (g.n === 8) return [reactions.recul];
    return [[], [reactions.recul], [reactions.surprise], [reactions.toux, reactions.pardon]][seed % 4];
  }
  if (g.phase === "end")
    return g.won === 100 ? [reactions.bravo, reactions.rire] : [seed % 2 ? reactions.bravo : reactions.yosh];
  if (g.skip) return [[reactions.ricanement], [reactions.yosh], [reactions.malice], []][seed % 4];
  if (g.won === 1 || g.won * 3 <= g.total) return [seed % 2 ? reactions.surprise : reactions.recul];
  return [[reactions.naruhodo], [], [], [reactions.question], [], [reactions.gorge]][seed % 6];
}
export function reading(g: Board, solo: boolean): Line[] {
  if (g.phase === "lobby") return lobby;
  if (g.phase === "theme")
    return [
      line(intro(g.n), 1.01, 0.91, 220, g.n === 8 ? "rally" : "present"),
      line(g.quip, 1.02, 0.96, 238, /pièce|\bor\b|coffre|trésor/i.test(g.quip) ? "coin" : "challenge"),
      pointAt(line(g.themes[0], 0.96, 0.98, 195, "choice"), 0, 2),
      either,
      pointAt(line(g.themes[1], 0.95, 0.86, 182, "choice"), 1, 2),
    ];
  if (g.phase === "suspense") return suspense;
  if (g.phase === "think" || g.phase === "bet")
    return [line(g.question, 1.027, 0.94, 232, "question"), ...choices(g.options)];
  return [
    pointAt(line(solution(g.correct), 1.035, 0.96, 128, "announce"), g.correct, g.options.length),
    line(g.options[g.correct], 0.976, 0.96, 306, "approve"),
    ...response(g),
    line(g.quip, 1.017, 0.94, 350, !g.won ? "sigh" : g.skip ? "challenge" : "present"),
    ...(g.won
      ? [
          line(solo ? "Tu conserves…" : "Vous conservez…", 1, 0.87, 95, "aside"),
          line(cash(g.won), 0.99, 0.9, 375, "coin"),
        ]
      : []),
    line(g.fact, 1.049, 0.88, 188, "explain"),
  ];
}
