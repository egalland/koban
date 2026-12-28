import * as T from "three";
import { group, clamp, dispose, renderer, lights } from "./form";
import { genzo } from "./genzo";
import { dais, focusX } from "./podium";
import type { Trick } from "@/lib/showcase";
import { visits } from "@/lib/visits";
import type { Direction } from "./theatre";

export type Sitting = {
  direction: Pick<Direction, "talking" | "pose" | "direction">;
  name: Trick;
  take: number;
  yaw: number;
  tilt: number;
  portrait: boolean;
  pause: boolean;
  onCue: () => void;
  select: (item: Trick) => void;
  highlight: (item?: Trick) => void;
};

export function exhibition(canvas: HTMLCanvasElement, current: () => Sitting, fail: () => void) {
  const r = renderer(canvas);
  const scene = new T.Scene();
  lights(scene);
  const pivot = group(scene),
    body = group(pivot);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  camera.position.z = 26;
  const { run, stage, metal } = genzo(
    body,
    canvas.clientHeight * (devicePixelRatio || 1) < 460,
    Math.random(),
    true,
  );
  const deck = dais(body);
  const gl = r.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  let w = 0,
    h = 0,
    prev = 0,
    id = 0,
    live = true,
    dirty = true,
    lastTake = -1;
  let angle = current().yaw,
    tilt = current().tilt,
    zoom = Number(current().portrait),
    time = 0;
  const direct = visits();
  let approach = 0,
    onStage = 0;
  // A tap selects the actual visible accessory. A drag rotates the stage.
  // Intersect the other surfaces too so a tap on his torso never selects
  // an object hidden behind him.
  const table = new Map<T.Object3D, Trick>(stage.items.map(({ node, key }) => [node, key]));
  table.set(metal, "coin");
  const area = canvas.parentElement!;
  const ray = new T.Raycaster(),
    point = new T.Vector2();
  let touch: { id: number; x: number; y: number } | undefined;
  let hoverTimer: number | undefined, over: Trick | undefined;
  const clear = () => {
    window.clearTimeout(hoverTimer);
    if (over) {
      over = undefined;
      current().highlight();
    }
  };
  const down = (e: PointerEvent) => {
    clear();
    if (e.button === 0 && e.isPrimary) touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const cancel = () => {
    touch = undefined;
  };
  const hitTest = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    point.set(((e.clientX - rect.x) * 2) / rect.width - 1, 1 - ((e.clientY - rect.y) * 2) / rect.height);
    ray.setFromCamera(point, camera);
    for (const hit of ray.intersectObject(body, true)) {
      let node: T.Object3D | null = hit.object;
      let key: Trick | undefined;
      let visible = true;
      while (node) {
        if (!node.visible) {
          visible = false;
          break;
        }
        key ??= table.get(node);
        node = node.parent;
      }
      if (!visible) continue;
      return key;
    }
  };
  const move = (e: PointerEvent) => {
    if (touch && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 6) cancel();
    if (e.buttons || e.pointerType !== "mouse" || !canvas.dataset.ready) return;
    // Wait until the pointer settles. No triangle tests on every frame
    // and no picking while the visitor turns the model.
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => {
      if (!live || touch) return;
      const next = hitTest(e);
      if (next !== over) {
        over = next;
        current().highlight(next);
      }
    }, 68);
  };
  const pick = (e: PointerEvent) => {
    if (!touch || touch.id !== e.pointerId || !canvas.dataset.ready) return;
    const tapped = Math.hypot(e.clientX - touch.x, e.clientY - touch.y) <= 6;
    cancel();
    if (tapped) {
      const key = hitTest(e);
      if (key) current().select(key);
    }
  };
  area.addEventListener("pointerleave", clear);
  area.addEventListener("pointerdown", down);
  area.addEventListener("pointermove", move);
  area.addEventListener("pointerup", pick);
  area.addEventListener("pointercancel", cancel);
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    r.setPixelRatio(Math.min(2, Math.max(1.38, devicePixelRatio || 1), Math.sqrt(1360000 / (w * h))));
    r.setSize(w, h, false);
    dirty = true;
  };
  const measure = new ResizeObserver(resize);
  measure.observe(canvas);
  const frame = (now: number) => {
    if (!live) return;
    id = requestAnimationFrame(frame);
    if (document.hidden || !w || !h) {
      prev = 0;
      return;
    }
    const { direction, name, take, yaw, tilt: tilting, portrait, pause } = current();
    const moving =
      Math.abs(angle - yaw) + Math.abs(tilt - tilting) + Math.abs(zoom - Number(portrait)) > 0.001;
    if (!dirty && take === lastTake && ((pause && !moving) || now - prev < (moving ? 14 : 27))) return;
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    const dt = prev ? clamp((now - prev) / 1000, 0, 0.642) : 0.016;
    prev = now;
    dirty = false;
    const pan = 1 - Math.exp(-dt * 21);
    angle += (yaw - angle) * pan;
    tilt += (tilting - tilt) * pan;
    zoom += (Number(portrait) - zoom) * (1 - Math.exp(-dt * 10));
    if (!pause || take !== lastTake) {
      // A slow frame must not skip the instant fingers close over a tool.
      const delta = Math.min(lastTake < 0 ? 0.02 : 0.143, dt);
      const n = Math.max(1, Math.ceil(delta / 0.061));
      for (let j = 0; j < n; j++) {
        time += delta / n;
        const cue = direct(name, take, delta / n);
        if (cue.started) current().onCue();
        const { pose, transfer } = cue;
        const route = run(time, {
          ...pose,
          exhibition: true,
          phase: transfer !== undefined ? "welcome" : pose.phase,
          curtain: transfer !== undefined ? undefined : pose.curtain,
          noCoin: !cue.hasCoin,
          exhibit: transfer !== undefined ? undefined : pose.exhibit,
          transfer,
          showAge: cue.age,
          take: cue.take,
          pose: direction.pose(),
          acting: direction.direction?.(),
          tx: 0,
          ty: 0,
          quiet: false,
          talking: direction.talking,
          tossId: cue.name === "coin" && cue.take > 0 ? 1 : 0,
          sketchId: pose.exhibit ? 1 : 0,
        });
        approach = route.frame;
        onStage = route.tool ? route.scene : route.frame;
      }
      lastTake = take;
    }
    const aspect = w / h;
    // Both feet and the whole side table stay in the wide shot. Portrait
    // tracks the hand at the stand, then returns to his face at the lift.
    const sweep = zoom * approach;
    const wide = 1 - zoom;
    const close = zoom - sweep;
    const span = 9.68 + 3.45 * Math.abs(Math.cos(angle));
    const effect = 0.49 * onStage;
    const scale =
      wide * Math.max(13.65 + Math.max(0, tilt - 0.18) * 2.12, span / aspect) +
      close * Math.max(5.96 + effect, (7.18 + effect) / aspect) +
      sweep * Math.max(8.81, 10.64 / aspect);
    camera.top = scale * 0.5;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    body.position.set(
      -focusX * wide + 3.024 * sweep + 0.152 * close * onStage,
      3.687 * wide + 0.555 * close + 1.833 * sweep,
      -0.486 * sweep,
    );
    pivot.rotation.set(tilt + 0.138 * sweep, angle - 0.316 * sweep, 0, "XYZ");
    deck.visible = zoom < 0.94 || scale > 14;
    r.render(scene, camera);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
  };
  resize();
  canvas.addEventListener("webglcontextlost", fail);
  void r
    .compileAsync(scene, camera)
    .then(() => {
      if (live) id = requestAnimationFrame(frame);
    })
    .catch(() => {
      if (live) fail();
    });
  return () => {
    live = false;
    cancelAnimationFrame(id);
    window.clearTimeout(hoverTimer);
    area.removeEventListener("pointerleave", clear);
    area.removeEventListener("pointerdown", down);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerup", pick);
    area.removeEventListener("pointercancel", cancel);
    canvas.removeEventListener("webglcontextlost", fail);
    measure.disconnect();
    if (fence) gl.deleteSync(fence);
    dispose(scene);
    r.dispose();
  };
}
