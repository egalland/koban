// Exercice de bout en bout avec le compte fictif du serveur de développement Sites.
import assert from "node:assert/strict";
import { questions } from "../lib/questions.ts";
const base = new URL(process.argv[2] || "http://127.0.0.1:5173");
if (base.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(base.hostname))
  throw Error("Serveur local uniquement");
const api = new URL("/api/scores", base),
  game = new URL("/api/game", base);
const guest = await (await fetch(api)).json();
assert.equal(guest.signedIn, false);
const login = new URL(guest.accountPath, base);
assert.equal(login.origin, base.origin);
const auth = await fetch(login, { redirect: "manual" });
assert.equal(auth.status, 302);
const cookie = auth.headers.get("set-cookie").split(";")[0];
async function req(endpoint, data, signed = true, status = 200) {
  const res = await fetch(endpoint, {
    headers: { "content-type": "application/json", ...(signed ? { cookie } : {}) },
    method: data ? "POST" : "GET",
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await res.json();
  assert.equal(res.status, status, JSON.stringify(result.error));
  assert.doesNotMatch(JSON.stringify(result), /"owner"|"userId"|"email"|"watched"|"said"|"joined"|"ops"/);
  return result;
}
const before = await req(api);
assert.equal(before.signedIn, true);
await req(api, { total: 99999999, alias: "Akira" }, true, 400);
await req(api, { alias: "Akira" }, false, 401);
const seats = [];
async function enter(data, signed = true) {
  const x = await req(game, { name: "Kaede", ...data }, signed);
  seats.push({ signed, ...x.session });
  return x.view;
}
const act = async (i, action, rest = {}) => {
  const { room, key, signed } = seats[i];
  const r = await req(game, { room, key, action, ...rest }, signed);
  assert.ok(!r.error, r.error);
  return r.view;
};
let v;
const all = async (action, rest = {}, n = seats.length) =>
  Promise.all(seats.slice(0, n).map((_, i) => act(i, action, rest)));
async function question(correct) {
  const round = v.game.round;
  await all("vote", { round, to: 0 });
  v = await act(0, "ready", { round });
  const q = questions.find((q) => q.text === v.game.question);
  const target = v.game.options.indexOf(q.answers[0]);
  assert.ok(target >= 0);
  await act(0, "move", {
    amount: 50,
    from: -1,
    to: correct ? target : (target + 1) % v.game.options.length,
    round,
  });
  v = await act(0, "validate", { round });
  assert.equal(v.game.phase, "suspense");
  if (v.game.n === 8) await enter({ action: "join", code: v.code }, false);
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, v.game.until - Date.now() + 65)));
  const replies = await Promise.all([all("sync"), all("sync"), all("sync")]);
  v = replies[0][0];
  assert.ok(replies.flat().every((r) => r.version === v.version));
  assert.equal(v.game.phase, v.game.n === 8 || !correct ? "end" : "answer");
  if (v.game.n === 8) {
    assert.equal(replies[0][2].credit, "guest");
    assert.deepEqual(replies[0][2].receipts, [{ round, gain: 500000 }]);
    assert.equal(replies[0][3].credit, "spectator");
    assert.ok(!replies[0][3].receipts);
  }
}
try {
  v = await enter({ action: "create", locked: true });
  await enter({ action: "join", code: v.code });
  await enter({ action: "join", code: v.code }, false);
  v = await act(0, "start", { round: v.game.round });
  for (const n of [1, 3, 5, 7, 8]) {
    assert.equal(v.game.n, n);
    await question(true);
    if (n === 8) break;
    assert.deepEqual((await req(api)).personal, before.personal);
    v = await act(0, "next", { round: v.game.round });
  }
  assert.equal(v.credit, "account");
  assert.equal(v.game.won, 100);
  await all("sync");
  const expected = {
    played: before.personal.played + 1,
    wins: before.personal.wins + 1,
    total: before.personal.total + 500000,
    best: 500000,
  };
  assert.deepEqual((await req(api)).personal, expected);
  console.log("Doublon de compte, 12 lectures simultanées du verdict, invité et spectateur vérifiés.");
  const publication = await req(api, { alias: "Kaede" });
  assert.ok(publication.ranking.some((r) => r.mine));
  const publicGuest = await req(api, undefined, false);
  assert.ok(publicGuest.ranking.some((r) => r.alias === "Kaede" && !r.mine));
  assert.equal(publicGuest.personal.wins, 0);
  assert.deepEqual(
    (await req(api, { alias: null })).ranking.filter((r) => r.mine),
    [],
  );
  v = await act(0, "reset", { round: v.game.round });
  await question(false);
  await all("sync");
  assert.deepEqual((await req(api)).personal, { ...expected, played: expected.played + 1 });
  console.log("Une victoire, 500 000 kōbans, classement facultatif, revanche perdue sans gain.");
} finally {
  await req(api, { alias: before.alias });
  for (let i = seats.length - 1; i >= 0; i--) await act(i, "leave").catch(() => {});
}
