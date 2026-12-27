import type { Board, Person, Command, Phase } from "./types.ts";
import { amount, letters, sum, ended } from "./types.ts";
import { bank, GRIP_MS, validZone, readyHand, pickCoins, pointOf, validSize, settle } from "./coins.ts";
import { questions } from "./questions.ts";

export type Hidden = Board & { deck: number[]; used: number[]; fixed: boolean };
const pick = <T>(set: T[]) => set[Math.floor(Math.random() * set.length)];
function shuffled<T>(a: T[]) {
  const copy = a.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function empty(): Hidden {
  return {
    phase: "lobby",
    round: crypto.randomUUID(),
    n: 0,
    since: 0,
    until: 0,
    total: 50,
    seal: true,
    on: -1,
    bonus: [true, true],
    themes: [],
    theme: "",
    votes: {},
    question: "",
    options: [],
    piles: [],
    pieces: bank(50),
    hands: [],
    moves: [],
    history: [],
    correct: -1,
    fact: "",
    won: 0,
    skip: false,
    quip: "",
    deck: [],
    used: [],
    fixed: false,
  };
}
function stage(g: Hidden, phase: Phase, t: number, seconds = 0) {
  if (phase !== "bet") g.hands = [];
  g.phase = phase;
  g.since = t;
  g.until = seconds ? t + seconds * 1000 : 0;
}
function themes(g: Hidden, n: number, t: number) {
  const level = n <= 2 ? 1 : n <= 4 ? 2 : n < 8 ? 3 : 4;
  const recent = g.history.slice(-2).map((h) => h.theme);
  const pool = questions
    .map((q, id) => ({ ...q, id }))
    .filter((q) => q.level === level && !recent.includes(q.theme));
  const names = shuffled(Array.from(new Set(pool.map((q) => q.theme)))).slice(0, 2);
  const deck = names.map((name) => {
    const same = pool.filter((q) => q.theme === name);
    const fresh = same.filter((q) => !g.used.includes(q.id));
    return pick(fresh.length ? fresh : same).id;
  });
  const carry = { seal: g.seal, bonus: g.bonus, history: g.history, total: g.won || g.total, used: g.used };
  Object.assign(g, empty(), carry, { n, themes: names, deck });
  g.pieces = bank(g.total);
  g.quip =
    n === 1
      ? "Deux thèmes, un seul chemin. Lequel choisis-tu ?"
      : n === 8
        ? "La finale. Une seule trappe gardera tout ton or."
        : pick([
            "Un bon choix vaut mieux qu’un long discours. Sauf les miens.",
            "Deux chemins. Mon genou me conseille le plus court.",
            "Suis ton instinct. Sauf s’il te conseille de fuir.",
            "Choisis ton terrain. Je m’occupe des pièges.",
          ]);
  stage(g, "theme", t, 15);
}
function choose(g: Hidden, people: Person[], t: number) {
  const balance = people.reduce((s, p) => s + (g.votes[p.id] === 1 ? 1 : g.votes[p.id] === 0 ? -1 : 0), 0);
  const idx = balance === 0 ? (g.votes[people[0].id] ?? pick([0, 1])) : balance > 0 ? 1 : 0;
  const id = g.deck[idx],
    q = questions[id];
  const count = g.n <= 4 ? 4 : g.n <= 7 ? 3 : 2;
  g.used = [id, ...g.used].slice(0, 100);
  g.theme = q.theme;
  g.question = q.text;
  g.options = shuffled([q.answers[0], ...shuffled(q.answers.slice(1)).slice(0, count - 1)]);
  g.correct = g.options.indexOf(q.answers[0]);
  g.fact = q.fact;
  g.piles = g.options.map(() => 0);
  stage(g, "think", t, 12);
}
function bet(g: Hidden, t: number) {
  stage(g, "bet", t, g.n <= 4 ? 45 : g.n < 8 ? 30 : 0);
}
function result(g: Hidden, t: number) {
  const saved = g.piles[g.correct];
  if (g.n <= 4 && g.on !== g.correct) g.seal = false;
  g.won = saved * (g.seal && g.n === 8 ? 2 : 1);
  g.skip = saved === g.total && g.n < 7;
  g.history.push({ n: g.n, theme: g.theme, saved: g.won, skip: g.skip });
  g.quip = !saved
    ? pick([
        "Mes trappes ont mieux mangé que moi ce soir.",
        "Tout a disparu. Même mon sourire.",
        "On dit que l’or ne fait pas le bonheur. Vérifions.",
      ])
    : g.n === 8
      ? g.seal
        ? "Tu as sauvé le sceau ! Le shōgun double ta fortune."
        : "L’or est à toi ! Je garde les trappes."
      : g.skip
        ? pick([
            "Coup parfait ! Tu sautes la prochaine question.",
            "Tout juste ! Même pas une pièce pour ma retraite.",
            "Sans faute ! Je range la prochaine question.",
          ])
        : saved === g.total
          ? "Impeccable. Place à la finale !"
          : pick([
              "Un peu moins d’or, un peu plus de sagesse.",
              "L’or qui reste fera moins mal au dos.",
              "Bien vu. Il reste de quoi payer le thé.",
            ]);
  stage(g, saved === 0 || g.n === 8 ? "end" : "answer", t);
}

export function advance(g: Hidden, people: Person[], now: number) {
  let changed = readyHand(g, people, now);
  while (g.until && now >= g.until) {
    const t = g.until;
    if (g.phase === "theme") choose(g, people, t);
    else if (g.phase === "think") bet(g, t);
    else if (g.phase === "bet") stage(g, "suspense", t, 2.8);
    else if (g.phase === "suspense") result(g, t);
    else break;
    changed = true;
  }
  return changed;
}
export function reveal(g: Hidden): Board {
  const shown: Board & { deck?: number[]; used?: number[] } = { ...g };
  delete shown.deck;
  delete shown.used;
  if (!ended(g.phase)) {
    shown.correct = -1;
    shown.fact = "";
  }
  return shown;
}
function log(g: Hidden, p: Person, what: string) {
  g.moves.unshift({ id: crypto.randomUUID(), name: p.name, color: p.color, what });
  g.moves.length = Math.min(8, g.moves.length);
}
export function play(g: Hidden, people: Person[], p: Person, c: Command, t: number): string | undefined {
  readyHand(g, people, t);
  const host = people[0].id === p.id;
  const { action, to = -2, from = -1, amount: size = 0 } = c;
  if (c.round !== g.round) return "La manche a changé.";
  if (["start", "next", "ready", "validate", "reset"].includes(action) && !host)
    return "Seul l’hôte peut le faire.";
  if ((action === "start" && g.phase === "lobby") || (action === "reset" && g.phase === "end")) {
    const used = g.used;
    Object.assign(g, empty(), { used });
    themes(g, 1, t);
    return;
  }
  if (action === "next" && g.phase === "answer") {
    themes(g, g.n + (g.skip ? 2 : 1), t);
    return;
  }
  if (action === "vote" && g.phase === "theme" && (to === 0 || to === 1)) {
    g.votes[p.id] = to;
    if (people.every((person) => person.id in g.votes)) choose(g, people, t);
    return;
  }
  if (action === "ready" && g.phase === "think") {
    bet(g, t);
    return;
  }
  if (g.phase !== "bet") return "Les mises sont fermées.";
  const left = g.total - sum(g.piles);
  if ((action === "validate" || action === "clear") && g.hands.length)
    return "Attends que toutes les pièces soient reposées.";
  if (action === "validate") {
    if (left !== 0) return "Place tout l’or avant de valider.";
    stage(g, "suspense", t, 2.8);
    return;
  }
  if (action === "bonus") {
    const b = g.n <= 4 ? 0 : 1;
    if (!g.bonus[b] || g.n === 8) return "Bonus indisponible.";
    g.bonus[b] = false;
    g.until += 10000;
    log(g, p, "ajoute 10 secondes");
    return;
  }
  if (action === "clear") {
    g.piles.fill(0);
    g.pieces = bank(g.total);
    g.on = -1;
    g.fixed = false;
    log(g, p, "reprend toutes les mises");
    return;
  }
  const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < g.piles.length;
  if (action === "seal" && g.n <= 4 && g.seal && valid(to) && g.piles[to]) {
    g.on = to;
    g.fixed = true;
    log(g, p, "place le sceau sur " + letters[to]);
    return;
  }
  if (action === "lift") {
    const point = pointOf(c.point);
    if (
      !point ||
      !validZone(g, from) ||
      !validSize(size) ||
      typeof c.grip !== "string" ||
      !/^[a-zA-Z0-9-]{1,40}$/.test(c.grip)
    )
      return "Prise invalide.";
    if (g.hands.some((h) => h.player === p.id)) return "Tu tiens déjà de l’or.";
    const ids = pickCoins(g, from, size, c.coin);
    if (!ids.length) return "Cette pièce a déjà été prise.";
    g.hands.push({ player: p.id, grip: c.grip, from, ids, point, expires: t + GRIP_MS });
    return;
  }
  let source = from;
  let ids: number[] = [];
  if (action === "drop" || action === "cancel") {
    const hand = g.hands.find((h) => h.player === p.id && h.grip === c.grip);
    if (!hand) return action === "cancel" ? undefined : "La pièce n’est plus dans ta main.";
    g.hands = g.hands.filter((h) => h !== hand);
    if (action === "cancel") return;
    if (!validZone(g, to)) return "Cette mise est hors du plateau.";
    source = hand.from;
    ids = hand.ids;
    if (source === to && to === -1) return;
  } else if (action === "move") {
    if (!validZone(g, from) || !validZone(g, to) || from === to || !validSize(size)) return "Mise invalide.";
    if (g.n === 8) {
      if (g.hands.length) return "Le trésor est dans une autre main.";
      ids = g.pieces.map((_, i) => i);
    } else {
      ids = pickCoins(g, from, size);
      if (!ids.length)
        return g.hands.some((h) => h.from === from)
          ? "Ces pièces sont déjà en main."
          : from === -1
            ? "Tout l’or est placé. Retire une mise pour la déplacer."
            : "Cette trappe est vide.";
    }
  } else return "Commande inconnue.";
  if (g.n === 8 && ids.length !== g.total) return "La finale se joue en une seule mise.";
  const error = settle(g, ids, to, c.slot);
  if (error) return error;
  if (source !== to)
    log(
      g,
      p,
      (to < 0 ? "reprend " : source < 0 ? "mise " : "déplace ") +
        amount(ids.length) +
        (source < 0 ? "" : " de " + letters[source]) +
        (to < 0 ? "" : " sur " + letters[to]),
    );
}
