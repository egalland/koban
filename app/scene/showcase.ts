import * as T from "three";
import { group, clamp, dispose, renderer, lights } from "./form";
import { genzo } from "./genzo";
import { dais } from "./podium";
import { scenario, type Trick } from "@/lib/showcase";
import type { Direction } from "./theatre";

export type Sitting = {
  direction: Pick<Direction, "talking" | "pose" | "direction">;
  name: Trick;
  take: number;
  yaw: number;
  tilt: number;
  portrait: boolean;
  pause: boolean;
};

export function exhibition(canvas: HTMLCanvasElement, current: () => Sitting, fail: () => void) {
  const r = renderer(canvas);
  const scene = new T.Scene();
  lights(scene);
  const pivot = group(scene),
    body = group(pivot);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  camera.position.z = 26;
  const { run } = genzo(body, canvas.clientHeight * (devicePixelRatio || 1) < 460, Math.random(), true);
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
  let pose = scenario(current().name, 0);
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
    const aspect = w / h;
    const scale = (1 - zoom) * Math.max(13.45, 8.52 / aspect) + zoom * Math.max(5.96, 7.18 / aspect);
    camera.top = scale * 0.5;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    body.position.y = 3.72 - zoom * 3.165;
    pivot.rotation.set(tilt, angle, 0, "XYZ");
    deck.visible = zoom < 0.78;
    if (!pause || take !== lastTake) {
      const changed = take !== lastTake;
      if (changed) pose = scenario(name, take);
      const steps = changed ? 1 : Math.ceil(dt / 0.078) || 1;
      for (let j = 0; j < steps; j++) {
        time += changed ? 0.022 : dt / steps;
        run(time, {
          ...pose,
          exhibition: true,
          take,
          quick: true,
          pose: direction.pose(),
          acting: direction.direction?.(),
          tx: 0,
          ty: 0,
          quiet: false,
          talking: direction.talking,
          tossId: name === "coin" && take > 0 ? 1 : 0,
          sketchId: pose.exhibit ? 1 : 0,
        });
      }
      lastTake = take;
    }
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
    canvas.removeEventListener("webglcontextlost", fail);
    measure.disconnect();
    if (fence) gl.deleteSync(fence);
    dispose(scene);
    r.dispose();
  };
}
