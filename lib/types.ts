import type { Prop } from "./interlude.ts";
import type { Finale, Curtain } from "./curtain.ts";
import type { Taunt } from "./banter.ts";
import type { Receipt } from "./score.ts";
export type Phase = "lobby" | "theme" | "think" | "bet" | "suspense" | "answer" | "end";
export type Person = { id: string; name: string; color: number };
export type Point = { zone: string; x: number; y: number; drag?: number; grip?: string };
export type Hand = {
  player: string;
  grip: string;
  from: number;
  ids: number[];
  expires: number;
  point: Point;
};
// Table-relative coordinates and arrival order survive a reconnect or a resize.
// The numbered slot remains available to older clients and the reserve.
export type Piece = { zone: number; slot: number; heap?: [x: number, y: number, order: number] };
export type Pointer = Point & { player: string; at: number };
export type Session = { room: string; key: string };
export type Listing = { id: string; title: string; count: number; locked: boolean; phase: Phase };
export type Log = { id: string; name: string; color: number; what: string };
export type Tally = Pick<Board, "total" | "question" | "options" | "correct" | "piles" | "fact"> & {
  sealOn?: number;
};
export type Round = {
  tally?: Tally;
  acts?: Prop[];
  n: number;
  theme: string;
  saved: number;
  skip: boolean;
  encore?: Finale;
};
export type Board = {
  round: string;
  show?: string;
  n: number;
  phase: Phase;
  until: number;
  since: number;
  readFor?: number;
  total: number;
  seal: boolean;
  on: number;
  bonus: boolean[];
  themes: string[];
  theme: string;
  votes: Record<string, number>;
  question: string;
  options: string[];
  piles: number[];
  pieces: Piece[];
  hands: Hand[];
  fixed: boolean;
  moves: Log[];
  history: Round[];
  correct: number;
  fact: string;
  won: number;
  skip: boolean;
  quip: string;
  taunt?: Taunt;
  curtain?: Curtain;
};
export type View = {
  id: string;
  title: string;
  code: string;
  solo: boolean;
  locked: boolean;
  me: string;
  credit?: "guest" | "account" | "spectator";
  receipts?: Receipt[];
  people: Person[];
  cursors: Pointer[];
  game: Board;
  version: number;
  now: number;
};
export type Command = {
  action: string;
  room?: string;
  key?: string;
  name?: string;
  title?: string;
  locked?: boolean;
  code?: string;
  round?: string;
  to?: number;
  from?: number;
  amount?: number;
  point?: Point | null;
  op?: string;
  resume?: boolean;
  coin?: number;
  slot?: number;
  grip?: string;
};
export type Reply = { view?: View; session?: Session; error?: string; rooms?: Listing[]; expired?: boolean };
export const K = 5000,
  CAP = 6,
  letters = "ABCD";
export const amount = (units: number) => new Intl.NumberFormat("fr-FR").format(units * K);
export const sum = (piles: number[]) => piles.reduce((a, b) => a + b, 0);
export const colors = ["#ae291b", "#176479", "#825398", "#98701b", "#20684c", "#a44468"];
export const ended = (phase: Phase) => phase === "answer" || phase === "end";
