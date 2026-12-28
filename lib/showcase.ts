// Display order matches the four-column print of the accessories.
import type { Prop } from "./interlude.ts";
import type { Curtain, Finale } from "./curtain.ts";
export const shelf = [
  ["coin", "Kōban"],
  ["katana", "Katana"],
  ["kabuto", "Casque"],
  ["oni", "Masque oni"],
  ["scroll", "Parchemin"],
  ["kunai", "Kunaï"],
  ["tea", "Thé"],
  ["fan", "Éventail"],
  ["drum", "Tambour"],
  ["lens", "Loupe"],
  ["clap", "Clap"],
  ["butterfly", "Papillon"],
] as const satisfies readonly (readonly [Prop | "coin", string])[];
export const scenes = [
  ["last", "Une pièce"],
  ["clean", "Sans-faute"],
  ["duet", "À deux"],
  ["team", "En équipe"],
  ["snatch", "Sur le fil"],
  ["bust", "Tout perdu"],
  ["escape", "Une de perdue"],
  ["heavy", "Grosse perte"],
  ["half", "La moitié"],
  ["saved", "Sauvetage"],
  ["guard", "Pièce défendue"],
  ["tardy", "Temps écoulé"],
  ["chain", "Série parfaite"],
  ["win", "Victoire"],
  ["double", "Mise doublée"],
  ["jackpot", "500 000"],
] as const satisfies readonly (readonly [Finale, string])[];
export type Trick = "beard" | (typeof shelf)[number][0] | Finale;
export function scenario(name: Trick, count: number) {
  const item: Prop | "coin" | undefined =
    name === "beard" ? "beard" : shelf.find(([key]) => key === name)?.[0];
  const kind = scenes.find(([key]) => key === name)?.[0];
  const curtain: Curtain | undefined = kind
    ? {
        kind,
        outcome:
          kind === "win" || kind === "jackpot" || kind === "double"
            ? "win"
            : kind === "bust" || kind === "tardy"
              ? "loss"
              : undefined,
        impact: 0.33,
        focus: count % 2 === 0 ? 0.12 : 0.87,
        players: kind === "duet" ? [-0.8, 0.8] : kind === "team" ? [-0.89, -0.34, 0.33, 0.92] : [0],
        amplitude: 0.96,
        variant: count % 4,
      }
    : undefined;
  return {
    curtain,
    exhibit: (item === "coin" ? undefined : item) as Prop | undefined,
    noCoin: name !== "coin",
    phase: kind ? "answer" : "welcome",
    mood: kind === "bust" || kind === "heavy" ? -0.83 : 0.27,
    verdict: curtain ? 0.52 : undefined,
  };
}
