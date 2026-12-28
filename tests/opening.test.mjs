import test from "node:test";
import assert from "node:assert/strict";
import { rally, titlePose, callAt, callLength } from "../lib/opening.ts";
import { mise } from "../lib/lines.ts";
test("la grande annonce appartient au début des mises et laisse la main immédiatement", () => {
  assert.equal(callAt(Infinity, false, false), undefined);
  assert.equal(callAt(-0.17, false, false), undefined);
  assert.equal(callAt(NaN, false, false), undefined);
  assert.equal(rally(false), mise(false)[0].text.toUpperCase());
  assert.equal(rally(true), "TOUT OU RIEN !");
  for (const quiet of [false, true])
    for (const final of [false, true]) {
      const end = callLength(final);
      assert.ok(callAt(0.37, final, quiet).fade === 1);
      assert.equal(callAt(end + 0.12, final, quiet), undefined);
      assert.equal(callAt(0.46, final, quiet, 0.25), undefined);
      assert.equal(callAt(end - 0.01, final, quiet, 0.25), undefined);
    }
});
test("la pose demeure sur la première rangée des trappes dans les quatre formats", () => {
  for (const [width, height, count, cols] of [
    [1280, 148, 4, 4],
    [1050, 120, 3, 3],
    [810, 112, 2, 2],
    [370, 75, 4, 2],
    [300, 64, 3, 2],
    [610, 67, 4, 4],
  ]) {
    const w = width / cols;
    const boxes = Array.from({ length: count }, (_, i) => ({
      x: w * (i % cols) + 3,
      y: 80 + (height + 50) * Math.floor(i / cols),
      w: w - 6,
      h: height,
    }));
    const pose = titlePose(boxes, callAt(0.5, count === 2, false));
    assert.ok(pose.y - pose.h / 2 >= 80);
    assert.ok(pose.y + pose.h / 2 <= 80 + height);
    assert.equal(pose.x, width * 0.5);
    assert.ok(pose.w <= width);
    assert.ok(pose.w >= width * 0.83);
    assert.deepEqual(titlePose(boxes, callAt(0.2, false, true)), titlePose(boxes, callAt(1.54, false, true)));
  }
});
