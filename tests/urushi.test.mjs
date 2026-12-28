import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { urushi } from "../app/scene/urushi.ts";
import { slot, tableX, surface, tableZ, wheelAt, pickupAt } from "../lib/stagecraft.ts";
import { blocking } from "../lib/interlude.ts";

function fixture() {
  const root = new T.Group();
  function add(parent) {
    const node = new T.Group();
    parent.add(node);
    return node;
  }
  const base = add(root),
    wheel = add(root);
  for (const node of [base, wheel]) {
    node.position.set(tableX, surface, tableZ);
    node.add(new T.Mesh(new T.BoxGeometry(), new T.MeshPhongMaterial({ shininess: 46 })));
  }
  const items = Object.keys(slot).map((key) => ({ key, node: add(root) }));
  const arm = add(root);
  const hands = Object.fromEntries(
    ["wrist", "thumb", "finger", "grip", "palm", "thenar", "knuckle", "metal"].map((k) => [k, add(arm)]),
  );
  const sample = urushi({ items, table: { base, wheel } }, hands);
  const { shadows, yaw } = wheel.children[0].material.uniforms;
  assert.equal(base.children[0].material.uniforms.shadows.value, shadows.value);
  return { root, arm, hands, wheel, base, items, shadows: shadows.value, yaw: yaw.value, sample };
}

test("Les ombres restent sur le plateau à travers un changement de cadrage", () => {
  const { root, arm, wheel, shadows, sample, items, yaw } = fixture();
  const turn = wheelAt("tea", pickupAt);
  wheel.rotation.y = turn;
  arm.position.set(-4, -3.9, 0.45);
  arm.rotation.y = 0.71;
  items.forEach(({ node, key }) => {
    const a = slot[key] + turn;
    node.rotation.y = a;
    node.position.set(tableX + Math.sin(a) * 2, surface + 0.55, tableZ + Math.cos(a) * 2);
  });
  sample();
  const original = shadows.map((v) => v.clone());
  assert.ok(Math.abs(yaw.y - Math.sin(turn)) < 1e-8);
  assert.ok(original.every((v) => Number.isFinite(v.length()) && v.w > 0));
  for (const zoom of [0.285, 0.508, 0.88]) {
    root.scale.setScalar(zoom);
    root.position.set(-7.8, 1, 2.4);
    root.rotation.set(0.41, -0.14, 0.04);
    sample();
    shadows.forEach((v, i) => assert.ok(v.clone().sub(original[i]).length() < 1e-6));
  }
});

test("Au lever et au retour du bol, seuls les volumes du bol et de la main bougent", () => {
  const { arm, hands, items, shadows, sample } = fixture();
  const cup = items.find((v) => v.key === "tea").node;
  cup.position.set(tableX + 1.6, surface + 0.404, tableZ + 1.08);
  arm.position.copy(cup.position);
  hands.thumb.position.y = 0.12;
  sample();
  const original = shadows.map((v) => v.clone());
  cup.position.y += 1.3;
  sample();
  const changed = () => shadows.map((v, i) => v.y - original[i].y).filter((y) => Math.abs(y) > 1e-5);
  assert.equal(changed().length, 2);
  assert.ok(changed().every((y) => Math.abs(y - 1.3) < 1e-5));
  hands.thumb.position.y += 0.36;
  sample();
  assert.equal(changed().length, 3);
  cup.position.y -= 1.3;
  hands.thumb.position.y -= 0.36;
  sample();
  assert.deepEqual(changed(), []);
});

test("Le reflet du katana suit le temps physique, même si la lecture a un autre débit", () => {
  for (const t of [0, 2.92, 3.246, 3.68, 4.27, 5.62, 7.24]) assert.equal(blocking(t).age, t);
});
