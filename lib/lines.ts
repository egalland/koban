import type { Board } from "./types.ts";
import { amount } from "./types.ts";

export type Line = { text: string; speed: number; pitch: number; gap: number };
export function line(text: string, speed = 1, pitch = 0.91, gap = 210): Line {
  return { text, speed, pitch, gap };
}
export const welcome = [
  line("Bienvenue au dojo.", 0.96, 0.9, 290),
  line("On me nomme Maître Genzō.", 0.94, 0.88, 380),
  line("Huit questions pour sauver ton or.", 1, 0.94, 450),
  line("Enfin…", 0.93, 0.89, 350),
  line("Si tu en es capable !", 1.01, 1),
];
export const lobby = [
  line("Le dojo est ouvert.", 0.94),
  line("Réunis ton équipe. Je prépare les trappes.", 1.02),
];
export const mise = (last: boolean) => [
  line(last ? "Une seule réponse. Tout, ou rien !" : "À vous de miser !", 1.04, 0.96),
];
export const hurry = [line("Cinq secondes !", 1.08, 1.04)];
export const suspense = [line("La bonne réponse est…", 0.9, 0.8, 650)];
export const finale = "La finale !";
export const intro = (n: number) => (n === 8 ? finale : "Question numéro " + n + ".");
export const solution = (i: number) => "La réponse " + String.fromCharCode(65 + i) + " !";
export const cash = (n: number) => amount(n) + " kōbans !";
export const either = line("Ou bien…", 0.98, 0.86, 140);
export function reading(g: Board, solo: boolean): Line[] {
  if (g.phase === "lobby") return lobby;
  if (g.phase === "theme")
    return [
      line(intro(g.n), 0.98, 0.86, 280),
      line(g.quip, 1.02, 0.96, 280),
      line(g.themes[0], 0.95, 0.98, 185),
      either,
      line(g.themes[1], 0.95, 0.85),
    ];
  if (g.phase === "suspense") return suspense;
  if (g.phase === "think" || g.phase === "bet")
    return [
      line(g.question, 1.02, 0.94, 335),
      ...g.options.flatMap((o, i) =>
        i === g.options.length - 1 ? [either, line(o, 1, 0.86, 220)] : [line(o, 1.02, 0.98, 205)],
      ),
    ];
  return [
    line(solution(g.correct), 0.98, 0.98, 155),
    line(g.options[g.correct], 0.94, 1, 345),
    line(g.quip, 1.025, 0.94, 390),
    ...(g.won
      ? [line(solo ? "Tu conserves…" : "Vous conservez…", 1, 0.87, 40), line(cash(g.won), 0.99, 0.9, 400)]
      : []),
    line(g.fact, 1.045, 0.88),
  ];
}
export function lineKey(text: string) {
  let id = 2166136261;
  for (const c of new TextEncoder().encode(text)) id = Math.imul(id ^ c, 16777619);
  return (id >>> 0).toString(36);
}
