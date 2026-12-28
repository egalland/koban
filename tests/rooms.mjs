import assert from "node:assert/strict";
const api = new URL("/api/game", process.argv[2] || "http://127.0.0.1:5173");
if (api.hostname !== "127.0.0.1" && api.hostname !== "localhost")
  throw Error("Ce test utilise un serveur local.");
async function post(data) {
  const res = await fetch(api, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}
const players = [];
async function join(data) {
  const r = await post({ name: "Aki", action: "join", ...data });
  assert.ok(r.view, JSON.stringify(r.error));
  players.push(r.session);
  return r.view;
}
const call = (index, action, fields = {}) => post({ ...players[index], action, ...fields });
try {
  const owner = await join({ action: "create", title: "Dojo d’essai", locked: true });
  const room = owner.id,
    code = owner.code;
  const list = await (await fetch(api)).json();
  const entry = list.rooms.find((x) => x.id === room);
  assert.ok(entry.locked);
  assert.equal("code" in entry, false);
  assert.equal("key" in owner.people[0], false);
  assert.ok((await post({ action: "join", room })).error);
  const guest = await join({ code });
  assert.notEqual(guest.people[0].name, guest.people[1].name);
  assert.ok((await call(1, "lock", { locked: false })).error);
  await call(0, "lock", { locked: false });
  await Promise.all(Array.from({ length: 4 }, () => join({ room })));
  assert.match((await post({ action: "join", room })).error, /complet/);
  const r = await call(0, "start", { round: owner.game.round });
  const round = r.view.game.round;
  assert.equal(r.view.people.length, 6);
  assert.equal(r.view.game.correct, -1);
  console.log("Annuaire, invitation, changement de verrou, doublons et six places vérifiés.");
  await Promise.all(players.map((_, i) => call(i, "vote", { round, to: i % 2 })));
  const start = (await call(0, "ready", { round })).view;
  assert.equal(start.game.phase, "bet");
  assert.equal(start.game.theme, start.game.themes[0]);
  const bets = await Promise.all(
    players.map((_, i) => call(i, "move", { round, from: -1, to: i % 3, amount: 5, op: "bet" + i })),
  );
  for (const b of bets) assert.ok(!b.error, b.error);
  const twice = await call(0, "move", { round, to: 0, amount: 5, op: "bet0" });
  assert.deepEqual(twice.view.game.piles, [10, 10, 10, 0]);
  assert.match((await call(1, "move", { round, to: 3, amount: 10 })).error, /vide/);
  await call(1, "sync", { point: { zone: "option1", x: 0.35, y: 0.45, drag: 5 } });
  const remote = (await call(0, "sync")).view.cursors[0];
  assert.equal(remote.zone, "option1");
  assert.equal(remote.drag, 5);
  assert.equal(remote.player, guest.me);
  console.log("Six mises simultanées, protection contre les doublons et curseur avec pile vérifiés.");
  const spot = { zone: "gold", x: 0.32, y: 0.47 };
  const coin = twice.view.game.pieces.findIndex((q) => q.zone === -1);
  const claims = await Promise.all(
    [0, 1].map((i) =>
      call(i, "lift", { coin, round, from: -1, point: spot, grip: "p" + i, op: "hand" + i, amount: 1 }),
    ),
  );
  assert.equal(claims.filter((r) => !r.error).length, 1);
  const winner = claims.findIndex((r) => !r.error);
  assert.equal((await call(winner, "cancel", { round, grip: "p" + winner })).view.game.hands.length, 0);
  const held = await Promise.all(
    players.map((_, i) =>
      call(i, "lift", { round, point: spot, from: -1, grip: "pair-" + i, op: "lift-" + i, amount: 1 }),
    ),
  );
  for (const h of held) assert.ok(!h.error, h.error);
  const all = (await call(0, "sync")).view.game.hands;
  assert.equal(all.length, 6);
  assert.equal(new Set(all.map((h) => h.ids[0])).size, 6);
  assert.match((await call(0, "clear", { round })).error, /reposées/);
  const placed = await Promise.all(
    players.map((_, i) => call(i, "drop", { round, to: i % 3, slot: i, grip: "pair-" + i, op: "drop-" + i })),
  );
  for (const d of placed) assert.ok(!d.error, d.error);
  const settled = (await call(0, "sync")).view.game;
  assert.equal(settled.hands.length, 0);
  assert.deepEqual(settled.piles, [12, 12, 12, 0]);
  assert.equal(settled.pieces.filter((q) => q.zone === -1).length, 14);
  const replay = (await call(2, "drop", { round, to: 2, slot: 2, grip: "pair-2", op: "drop-2" })).view.game;
  assert.deepEqual(replay.pieces, settled.pieces);
  console.log("Conflit de prise, six mains en parallèle, dépôts simultanés et répétition réseau vérifiés.");
  await call(0, "leave");
  const next = await call(1, "sync");
  assert.equal(next.view.people[0].id, guest.me);
  assert.equal((await call(1, "lock", { locked: true })).view.locked, true);
  console.log("Transfert d’hôte OK.");
  for (let i = players.length - 1; i >= 2; i--) assert.deepEqual(await call(i, "leave"), {});
  await call(1, "sync", { point: spot });
  assert.deepEqual(await call(1, "leave"), {});
  assert.equal((await call(1, "sync")).expired, true);
  players.length = 0;
  console.log("Fermeture du salon et de son dernier curseur OK.");
} finally {
  for (const player of players) await post({ ...player, action: "leave" });
}
