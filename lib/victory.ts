import type { Board } from "./types.ts";

// A single take per proclamation, so that the call and the punchline
// belong to the same breath. The room's curtain chooses for every player.
export const honours: Record<string, readonly [string, string]> = {
  Japon: [
    "Victoire ! Au Japon, les samouraïs saluent une telle maîtrise.",
    "Victoire ! Le Japon peut être fier. Moi aussi, d’ailleurs.",
  ],
  Nature: [
    "Victoire ! La nature est généreuse. Mon coffre l’est un peu moins.",
    "Victoire ! Dans la nature, le héron attend son heure. Quel coup de bec !",
  ],
  Cinéma: [
    "Victoire ! Coupez ! Cette scène mérite un tonnerre d’applaudissements.",
    "Victoire ! Du grand cinéma. Et pour une fois, le trésor est vrai !",
  ],
  Histoire: [
    "Victoire ! Qu’on apporte mon pinceau. Ce coup entre dans l’histoire.",
    "Victoire ! Les livres d’histoire retiendront cette dernière mise.",
  ],
  Géographie: [
    "Victoire ! Avec un tel sens de l’orientation, à quoi bon une carte ?",
    "Victoire ! La géographie mène à tout. Même à mon trésor.",
  ],
  Sciences: [
    "Victoire ! La science est formelle. L’or est en de bonnes mains.",
    "Victoire ! L’expérience est concluante. Mon coffre est bien plus léger.",
  ],
  Sports: [
    "Victoire ! Quelle finale ! La médaille est en or, et le reste aussi.",
    "Victoire ! Quelle course ! J’en ai le souffle coupé.",
  ],
  Arts: [
    "Victoire ! Ce dernier coup de pinceau, c’est du grand art.",
    "Victoire ! Un chef-d’œuvre. Il ne manque plus que la signature.",
  ],
  Cuisine: [
    "Victoire ! De l’audace et du génie. Voilà la recette du succès.",
    "Victoire ! Le trésor est servi. Mes compliments au chef !",
  ],
  Musique: [
    "Victoire ! Quel concert ! Pas la moindre fausse note. Bravo !",
    "Victoire ! Le chant des pièces d’or, voilà ma musique préférée.",
  ],
};

export const curtainRise = 1280;
export function proclamation(game: Pick<Board, "theme" | "curtain">) {
  return honours[game.theme]?.[(game.curtain?.variant ?? 0) % 2] ?? "Victoire ! Je m’incline.";
}
