import test from "node:test";
import assert from "node:assert/strict";
import { inviteLink, pagesOrigin, pagesPath, siteOrigin, gameApi } from "../lib/addresses.ts";
test("Un lien d’invitation reste sous le dossier du jeu et ne contient que son code", () => {
  assert.equal(inviteLink(pagesOrigin, "W2N7XB"), pagesOrigin + pagesPath + "#salon=W2N7XB");
  assert.equal(inviteLink(siteOrigin, "W2N7XB"), siteOrigin + "/#salon=W2N7XB");
  assert.equal(inviteLink("http://localhost:5173", "W2N7XB"), "http://localhost:5173/#salon=W2N7XB");
});
test("Seule la version Pages contacte le serveur ChatGPT à distance", (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "location");
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "location", old);
    else Reflect.deleteProperty(globalThis, "location");
  });
  for (const origin of [pagesOrigin, siteOrigin, "http://localhost:5173"]) {
    Object.defineProperty(globalThis, "location", { value: new URL(origin), configurable: true });
    for (const path of ["/api/game", "/api/scores"])
      assert.equal(gameApi(path), origin === pagesOrigin ? siteOrigin + path : path);
  }
});
