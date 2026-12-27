export type Totals = { played: number; wins: number; total: number; best: number };
export type Receipt = { round: string; gain: number };
export type GuestBook = Totals & { recent: string[] };
export type Ranking = { alias: string; wins: number; total: number; mine: boolean };
export type Scores = {
  signedIn: boolean;
  personal: Totals;
  alias: string | null;
  ranking: Ranking[];
  accountPath: string;
};
export const initialScore: Totals = { played: 0, wins: 0, total: 0, best: 0 };
export function guestBook(data: string): GuestBook {
  try {
    const value = JSON.parse(data);
    if (
      Array.isArray(value?.recent) &&
      Object.keys(initialScore).every((key) => Number.isSafeInteger(value[key]) && value[key] >= 0)
    )
      return value;
  } catch {
    /* Premier passage ou stockage inaccessible. */
  }
  return { ...initialScore, recent: [] };
}
// Les reçus des invités restent dans le navigateur, sans import vers un compte.
export function addReceipts(book: GuestBook, receipts: Receipt[]) {
  for (const { round, gain } of receipts) {
    if (book.recent.includes(round)) continue;
    book = {
      recent: [round, ...book.recent].slice(0, 256),
      played: book.played + 1,
      wins: book.wins + Number(gain > 0),
      total: book.total + gain,
      best: Math.max(book.best, gain),
    };
  }
  return book;
}
export const numberLabel = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
export const winsLabel = (n: number) => numberLabel(n) + (n > 1 ? " victoires" : " victoire");
