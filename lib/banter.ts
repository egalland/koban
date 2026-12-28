import { line, type Line, type Acting } from "./lines.ts";

// Répliques de plateau. Elles décrivent exclusivement les déplacements
// de l'or, avec le même ton quelle que soit la réponse choisie.
export const taunts = {
  sweep: [
    "Tout le coffre ? Quel panache !",
    "Et mon pourboire, alors ?",
    "Le coffre est au régime !",
    "Mon banquier vient de pâlir.",
    "Tout d’un coup ? Même pas peur !",
    "Doucement, c’est mon héritage !",
  ],
  late: [
    "Demi-tour au gong !",
    "J’ai pris dix ans, là !",
    "Le gong aussi a sursauté !",
    "On a failli attendre !",
    "Quel virage, mes aïeux !",
    "Le suspense, c’est mon métier !",
  ],
  shuffle: [
    "Mes pièces ont le tournis !",
    "Elles font du tourisme ?",
    "Je compte ou j’attends ?",
    "On promène le trésor ?",
  ],
  split: [
    "On coupe le sushi en deux ?",
    "Quelle élégante hésitation !",
    "Même ma barbe se divise !",
    "Un jumeau de chaque côté !",
  ],
  undo: [
    "Ah, on remballe ?",
    "Retour à la case départ !",
    "C’était une répétition ?",
    "On efface tout, hein ?",
  ],
  duo: [
    "C’est un ballet ou une mise ?",
    "Oh ! Un duo de ninjas !",
    "Vous répétez en secret ?",
    "Quelle chorégraphie !",
  ],
};
export type Mischief = keyof typeof taunts;
export type Taunt = { at: number; kind: Mischief; text: string };
const delivery: Record<Mischief, Acting> = {
  sweep: "wonder",
  late: "rally",
  shuffle: "aside",
  split: "murmur",
  undo: "challenge",
  duo: "approve",
};
export function banterLine({ kind, text }: Taunt): Line {
  return { ...line(text, 1, 0.94, 40, delivery[kind]), extra: true };
}
