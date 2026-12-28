import assert from "node:assert/strict";
import test from "node:test";
import { pagesOrigin, siteOrigin } from "../lib/addresses.ts";
import { preflight, serve } from "../lib/pages-access.ts";

const request = (method, origin, headers = {}, base = siteOrigin) =>
  new Request(base + "/api/game", {
    method,
    headers: { ...(origin && { Origin: origin }), ...headers },
  });
const options = (endpoint, method, fields = "Content-Type", origin = pagesOrigin) =>
  preflight(
    request("OPTIONS", origin, {
      "Access-Control-Request-Method": method,
      "Access-Control-Request-Headers": fields,
    }),
    endpoint,
  );
const user = async () => ({ userId: "joueur" });
const status = async (owner) => Response.json({ connected: !!owner });
const verifyGuest = (res) => {
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "https://egalland.github.io");
  assert.equal(res.headers.has("Access-Control-Allow-Credentials"), false);
  assert.match(res.headers.get("Vary"), /Origin/);
};

test("Pages peut lire l’annuaire et le classement, puis jouer en JSON", () => {
  for (const [endpoint, method] of [
    ["game", "GET"],
    ["scores", "GET"],
    ["game", "POST"],
  ]) {
    const res = options(endpoint, method, "content-type");
    assert.equal(res.status, 204);
    verifyGuest(res);
    assert.equal(
      res.headers.get("Access-Control-Allow-Methods"),
      endpoint === "scores" ? "GET" : "GET, POST",
    );
    assert.equal(res.headers.get("Access-Control-Allow-Headers"), "Content-Type");
  }
});

test("La prévalidation exclut les autres origines, les en-têtes de compte et la publication du score", () => {
  for (const res of [
    options("game", "DELETE"),
    options("game", "POST", "Content-Type, Authorization"),
    options("scores", "GET", "oai-authenticated-user-id"),
    options("game", "POST", "Content-Type", pagesOrigin + ".example.org"),
    options("scores", "POST"),
  ]) {
    assert.equal(res.status, 403);
    assert.equal(res.headers.has("Access-Control-Allow-Origin"), false);
  }
});

test("Depuis Pages, un compte déjà connecté au dojo n’est jamais consulté", async () => {
  let logins = 0;
  for (const [endpoint, method] of [
    ["game", "GET"],
    ["scores", "GET"],
    ["game", "POST"],
  ]) {
    const req = request(method, pagesOrigin, { "Sec-Fetch-Site": "cross-site", Cookie: "test=1" });
    const res = await serve(req, endpoint, status, () => {
      logins++;
      return user();
    });
    assert.equal(res.status, 200);
    verifyGuest(res);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
    assert.deepEqual(await res.json(), { connected: false });
  }
  assert.equal(logins, 0);
});

test("Les erreurs du jeu sont lisibles sur Pages sans exposer de détails du serveur", async (t) => {
  t.mock.method(console, "error", () => {});
  const req = request("POST", pagesOrigin);
  const badCode = await serve(req, "game", async () =>
    Response.json({ error: "Code incorrect." }, { status: 404 }),
  );
  assert.equal(badCode.status, 404);
  verifyGuest(badCode);
  const failed = await serve(req, "game", async () => {
    throw Error("information interne");
  });
  assert.equal(failed.status, 503);
  verifyGuest(failed);
  assert.doesNotMatch(await failed.text(), /information interne/);
});

test("Les requêtes refusées n’atteignent jamais le jeu ou les réglages du compte", async () => {
  let calls = 0;
  const called = async () => {
    calls++;
    return Response.json({});
  };
  for (const [endpoint, req] of [
    ["game", request("POST", pagesOrigin + ".example.org")],
    ["game", request("POST", "null")],
    ["game", request("GET", "http://egalland.github.io")],
    ["game", request("GET", null, { "Sec-Fetch-Site": "cross-site" })],
    ["scores", request("POST", pagesOrigin)],
  ]) {
    const res = await serve(req, endpoint, called, called);
    assert.equal(res.status, 403);
    assert.equal(res.headers.has("Access-Control-Allow-Origin"), false);
  }
  assert.equal(calls, 0);
});

test("Les requêtes natives et le serveur local conservent leur compte", async () => {
  const local = "http://127.0.0.1:5173";
  for (const req of [
    request("GET", null),
    request("POST", siteOrigin),
    request("POST", local, {}, local),
    request("POST", siteOrigin, {}, local),
  ]) {
    const res = await serve(req, "scores", status, user);
    assert.equal(res.headers.has("Access-Control-Allow-Origin"), false);
    assert.deepEqual(await res.json(), { connected: true });
  }
});
