import { footlights, byobu, silk, autumn, type Footlights } from "./lamplight";
import { projector } from "./projector";
import type { Stage } from "../../lib/gesture";
import { bridge } from "../../lib/stagecraft";
import type { Curtain } from "../../lib/curtain";
import type { Taunt } from "../../lib/banter.ts";
import * as T from "three";
import { group, renderer, batch, dispose, geometry, clamp, lights, studio, turn } from "./form";
import { dais, focusX } from "./podium";
import { genzo } from "./genzo";
import type { Episode, Prop } from "../../lib/interlude";
import type { Performance } from "../../lib/lines";
export type Direction = {
  pose: () => number;
  direction?: () => Performance | undefined;
  talking: boolean;
  mood: number;
  phase: string;
  piles?: readonly number[];
  taunt?: Taunt;
  curtain?: Curtain;
  noCoin?: boolean;
  full?: boolean;
  celebration?: boolean;
  carrying?: Stage["carrying"];
  verdict?: number;
  tossId?: number;
  sketchId?: number;
  rehearsal?: boolean;
  onSound?: Stage["onSound"];
  onRemark?: Stage["onRemark"];
  onSurprise?: (prop: Prop) => void;
  episode?: Episode;
};
const { mesh, box, disk, hoop, ball, profile } = studio();
const black = "~#211419",
  red = "~#9f2616",
  gold = "+#e2a840";
function lantern(side: number, glow: Footlights) {
  const lamp = new T.Group();
  lamp.position.set(0, 2.18, 1.58);
  const line = (y: number, r: number, h: number, c: string) => disk(lamp, c, 0, y, 0, r, r, h);
  line(-0.19, 0.038, 0.49, black);
  line(-0.363, 0.144, 0.082, gold);
  line(-0.447, 0.263, 0.102, black);
  const coat: [number, number, number, number?][] = [];
  for (let i = 0; i < 17; i++) {
    const t = i / 16,
      r = 0.243 + 0.207 * Math.pow(Math.sin(t * Math.PI), 0.468);
    coat.push([-1.623 + t * 1.164, r, r]);
    if (i % 2 === 0) hoop(lamp, "*#921810", 0, -1.623 + t * 1.164, 0, r, 0.014).rotation.x = Math.PI / 2;
  }
  profile(lamp, silk(glow, side), coat);
  line(-1.655, 0.265, 0.119, black);
  line(-1.734, 0.153, 0.041, gold);
  line(-1.843, 0.045, 0.243, red);
  disk(lamp, red, 0, -2.047, 0, 0.043, 0.125, 0.436);
  ball(lamp, gold, 0, -1.91, 0, 0.081);
  ball(lamp, "=#ffdf79", 0, -1.048, 0.43, 0.236, 0.253, 0.039);
  hoop(lamp, "=#3c1910", 0, -1.048, 0.466, 0.223, 0.017);
  for (let i = 0; i < 8; i++) {
    const a = (turn * i) / 8;
    ball(
      lamp,
      "=#471b12",
      0.107 * Math.sin(a),
      -1.048 + 0.107 * Math.cos(a),
      0.475,
      0.035,
      0.063,
      0.012,
      10,
    ).rotation.z = -a;
  }
  line(-1.763, 0.089, 0.018, gold);
  line(-1.863, 0.091, 0.022, gold);
  line(-0.424, 0.269, 0.012, gold);
  line(-1.687, 0.27, 0.013, gold);
  for (let i = 0; i < 9; i++) {
    const a = (turn * i) / 9;
    const strand = disk(
      lamp,
      i % 3 ? "~#b6220c" : "+#d07322",
      0.076 * Math.cos(a),
      -2.116,
      0.076 * Math.sin(a),
      0.018,
      0.012,
      0.383 + 0.031 * Math.cos(4 * a),
      6,
    );
    strand.rotation.set(-0.252 * Math.sin(a), 0, 0.252 * Math.cos(a));
  }
  return lamp;
}
function screen(p: T.Object3D, ink: T.ShaderMaterial, w: number, small: boolean, lamps: T.Group[]) {
  const scenery = group(p);
  // One continuous print across the alternating planes of a byōbu.
  const points: number[] = [],
    tri: number[] = [],
    colors: number[] = [],
    uv: number[] = [];
  // Keep the solar disc circular. Stretch only the central sky,
  // well inside the question bubble, never the outer thirds.
  const n = small ? 6 : 2 * Math.round(w / 3.73);
  const phys = w + 1;
  const u = (t: number) => {
    const half = phys / 2,
      d = Math.min(t, 1 - t) * phys;
    const margin = Math.min(half * 0.78, 4.52);
    const edge = (margin - 0.5) / 12.6;
    const f = d < margin ? (d - 0.5) / 12.6 : edge + ((0.5 - edge) * (d - margin)) / (half - margin);
    return t < 0.5 ? f : 1 - f;
  };
  for (let i = 0; i < n; i++) {
    const start = -phys / 2 + (phys * i) / n,
      x = start + phys / n,
      z = -3.52 + (i % 2 ? 0.445 : 0),
      z2 = -7.04 + 0.445 - z;
    const shade = i % 2 ? 0.906 : 1;
    points.push(start, -2.32, z, x, -2.32, z2, start, 2.32, z, x, 2.32, z2);
    const id = i * 4;
    tri.push(id, id + 1, id + 2, id + 2, id + 1, id + 3);
    const a = u(i / n),
      b = u((i + 1) / n);
    uv.push(a, -0.117, b, -0.117, a, 0.988, b, 0.988);
    for (const t of [0.86, 0.86, 1, 1]) colors.push(t * shade, t * shade, t * shade);
    box(scenery, "~#5a3b2a", start, 0, z + 0.003, 0.01, 4.7, 0.018);
    for (const y of [-1.53, 1.72]) box(scenery, gold, start, y, z + 0.016, 0.041, 0.241, 0.026);
  }
  mesh(scenery, geometry(points, tri, colors, uv), ink);
  const porch = group(p, 0, 0, -1.56);
  // Split bamboo balusters and a pitched cap on the veranda.
  const indigo = "~#201622",
    oxblood = "~#66141a",
    copper = "+#b9792e";
  box(porch, indigo, 0, -1.993, 0, w + 1, 0.342, 0.237);
  box(porch, oxblood, 0, -1.844, 0.15, w + 1, 0.123, 0.14);
  box(porch, copper, 0, -1.78, 0.212, w + 1, 0.021, 0.051);
  box(porch, copper, 0, -2.059, 0.238, w + 1, 0.022, 0.021);
  box(porch, "~#481826", 0, -1.532, 0, w + 1, 0.098, 0.209);
  box(porch, red, 0, -1.461, 0.099, w + 1, 0.112, 0.12);
  box(porch, copper, 0, -1.395, 0.075, w + 1, 0.028, 0.102);
  const bays = Math.max(2, Math.round(w / 2.95)),
    span = (w - 0.32) / bays;
  for (let i = 0; i < bays; i++) {
    const a = -(w - 0.32) * 0.5 + i * span;
    for (let j = 1; j < 6; j++) {
      const x = a + (j * span) / 6;
      box(porch, oxblood, x, -1.658, 0, 0.052, 0.282, 0.091);
      box(porch, copper, x, -1.604, 0.065, 0.067, 0.039, 0.037);
    }
    if (!i) continue;
    box(porch, oxblood, a, -1.819, 0.214, 0.171, 0.89, 0.177);
    box(porch, red, a - 0.038, -1.713, 0.306, 0.045, 0.58, 0.016);
    for (const y of [-1.903, -1.334]) {
      box(porch, black, a, y, 0.228, 0.234, 0.149, 0.209);
      for (const s of [-1, 1]) box(porch, copper, a, y + s * 0.067, 0.236, 0.241, 0.021, 0.216);
      ball(porch, gold, a, y, 0.345, 0.034, 0.034, 0.017, 8);
    }
    disk(porch, black, a, -1.243, 0.209, 0.011, 0.158, 0.092, 8);
    disk(porch, copper, a, -1.222, 0.209, 0.019, 0.106, 0.066, 8);
  }
  // Carved, gilt brackets on the lintel. The suspension pins are
  // directly over the paper lamps, even on a narrow portrait crop.
  const scale = clamp(w / 16.8, 0.51, 0.89);
  const reach = 0.234 + 0.688 * scale;
  box(porch, black, 0, 2.079, 0, w + 1, 0.217, 0.527);
  box(porch, copper, 0, 1.975, 0.279, w + 1, 0.027, 0.039);
  box(porch, oxblood, 0, 2.033, 0.29, w + 1, 0.062, 0.032);
  for (const s of [-1, 1]) {
    const x = (w / 2 - 0.117) * s;
    const beam = (u: number) => s * (w * 0.5 - u);
    disk(porch, oxblood, x, 0, 0.471, 0.213, 0.237, 5);
    for (const y of [-1.957, -1.394, 1.825]) {
      disk(porch, black, x, y, 0.474, 0.246, 0.246, 0.229);
      for (const f of [-1, 1]) disk(porch, copper, x, y + f * 0.102, 0.474, 0.253, 0.253, 0.022);
      for (const a of [-0.64, 0.08, 0.72])
        ball(porch, gold, x + 0.235 * Math.sin(a), y, 0.466 + 0.253 * Math.cos(a), 0.032, 0.032, 0.02, 8);
    }
    for (const [distance, size, finish] of [
      [0.28, 0.074, copper],
      [0.345, 0.026, black],
      [0.4, 0.021, copper],
    ] as const) {
      box(porch, finish, beam(distance), 0.166, 0.072, size, 3.54, 0.035);
    }
    box(porch, red, beam(reach * 0.56), 1.887, 0.577, reach * 1.14, 0.093, 0.132);
    box(porch, gold, beam(reach * 0.56), 1.94, 0.652, reach * 1.17, 0.019, 0.037);
    const length = reach - 0.418;
    for (const dir of [-1, 1]) {
      const arm = box(
        porch,
        dir < 0 ? oxblood : copper,
        beam(0.365 + 0.5 * length),
        1.813 + dir * 0.035,
        0.622,
        Math.hypot(length, 0.249),
        0.083,
        0.095,
      );
      arm.rotation.z = -s * Math.atan2(0.249, length);
    }
    box(porch, indigo, beam(reach), 1.894, 0.636, 0.189, 0.161, 0.156);
    box(porch, gold, beam(reach), 1.893, 0.725, 0.078, 0.078, 0.016).rotation.z = Math.PI / 4;
  }
  lamps.forEach((lamp, i) => {
    lamp.visible = i === 0 || w > 13.6;
    lamp.position.x = (i ? 1 : -1) * (w / 2 - reach);
    lamp.position.y = 1.89 + 0.316 * scale;
    lamp.scale.setScalar(scale);
    porch.add(lamp);
  });
  batch(p);
  return { porch, scenery, lamps };
}
export function theatre(
  canvas: HTMLCanvasElement,
  anchor: HTMLElement,
  latest: () => Direction,
  fail: () => void,
  portrait = false,
) {
  // Match the magnifier's RGBA framebuffer on the stage and in the gallery.
  const r = renderer(canvas, true);
  if (!portrait) r.setClearColor(0x26130f, 1);
  const scene = new T.Scene();
  const sources = lights(scene);
  const camera = new T.OrthographicCamera(-1, 1, 2.12, -2.12, 0.1, 80);
  camera.position.z = 12;
  // Fewer subdivisions on the small bust, full meshes in the large portrait.
  const { actor, run, body, head, stage } = genzo(
    scene,
    canvas.clientHeight * (devicePixelRatio || 1) < 470,
    Math.random(),
    true,
  );
  const deck = dais(actor);
  let centre = 0,
    space = 0,
    centred = false;
  let closeScale = 1,
    closeLevel = 0,
    framing = latest().full ? 1 : 0;
  const light = footlights(portrait);
  actor.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const m = part.material;
    if (m instanceof T.ShaderMaterial && m.uniforms.bounce) m.uniforms.bounce.value = light.bounce;
  });
  const leaves = autumn(scene, light, portrait);
  const film = projector(r, light.cue, portrait);
  const tex = portrait
    ? undefined
    : new T.TextureLoader().load(
        "./vagues.webp",
        () => {
          needs = true;
        },
        undefined,
        () => {},
      );
  if (tex) tex.colorSpace = T.SRGBColorSpace;
  // The folding panels change width when a question replaces the vote.
  // Keep the compiled lighting programs and both lamps through the cut.
  const ink = tex ? byobu(tex, light) : undefined;
  const lanterns = ink ? [lantern(-1, light), lantern(1, light)] : [];
  const bg = group(scene, 0, 0, -3.66);
  let set: ReturnType<typeof screen> | undefined;
  let width = 0,
    h = 0,
    w = 0,
    x = 0,
    y = 0,
    px = 0,
    py = 0,
    prev = 0,
    needs = true,
    alive = true,
    displayed = true;
  const resize = () => {
    const bound = canvas.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    if (!bound.width || !bound.height) return;
    const scale = 4.24 / bound.height;
    width = bound.width * scale;
    space = a.width * scale;
    centred = a.width > bound.width * 0.89;
    centre = (a.x + a.width / 2 - bound.x) * scale - width / 2;
    // Keep the entire gesture in the stage, from the topknot down to the sleeves.
    const s = clamp((a.width * scale) / 4.326, portrait ? 0.762 : 0.65, portrait ? 0.897 : 0.878);
    closeLevel = Math.min(0.195, (portrait ? 1.99 : 1.885) - 2.009 * s, 3.04 * s - 2.12);
    closeScale = s;
    if (w !== bound.width || h !== bound.height) {
      w = bound.width;
      h = bound.height;
      r.setDrawingBufferSize(w, h, Math.min(window.devicePixelRatio || 1, 1.8, Math.sqrt(1000000 / (w * h))));
      film.resize();
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.updateProjectionMatrix();
      if (set) {
        for (const lamp of lanterns) lamp.removeFromParent();
        bg.traverse((part) => {
          if (part instanceof T.Mesh) part.geometry.dispose();
        });
        bg.clear();
      }
      if (ink) set = screen(bg, ink, width, width < 10, lanterns);
    }
    needs = true;
  };
  const move = (e: PointerEvent) => {
    const a = anchor.getBoundingClientRect();
    x = clamp(((e.clientX - a.left - a.width / 2) / window.innerWidth) * 1.32, -1, 1);
    y = clamp(((e.clientY - a.top - a.height * 0.455) / window.innerHeight) * 1.82, -1, 1);
  };
  const leave = () => {
    x = 0;
    y = 0;
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const refreshMotion = () => {
    needs = true;
  };
  reduce.addEventListener("change", refreshMotion);
  const ro = new ResizeObserver(resize);
  ro.observe(anchor);
  ro.observe(canvas);
  const io = new IntersectionObserver((events) => {
    displayed = events[0].isIntersecting;
    needs = true;
  });
  io.observe(canvas);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("blur", leave);
  canvas.addEventListener("webglcontextlost", fail);
  const offset = performance.now();
  // Never queue a second portrait behind a frame that the GPU has not
  // completed. Keep input, shared hands and the quiz clock responsive.
  const gl = r.getContext() as WebGL2RenderingContext;
  let previousFrame: WebGLSync | null = null;
  let cooldown = 0;
  let id = 0,
    lastPose = -1,
    lastPhase = "",
    lastTalk = false;
  const animate = (now: number) => {
    if (!alive) return;
    id = requestAnimationFrame(animate);
    if (!displayed || document.hidden || !w || !h) return;
    const data = latest(),
      quiet = reduce.matches;
    const pose = data.pose(),
      talking = data.talking;
    const target = data.full ? 1 : 0;
    if (
      quiet &&
      !needs &&
      target === framing &&
      pose === lastPose &&
      talking === lastTalk &&
      lastPhase === data.phase
    )
      return;
    if (!needs && now - prev < (talking ? 25 : 38)) return;
    if (!needs && data.phase === lastPhase && now < cooldown) return;
    if (previousFrame) {
      if (gl.clientWaitSync(previousFrame, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(previousFrame);
      previousFrame = null;
    }
    const before = performance.now();
    const delta = clamp((now - prev) / 145);
    const d = Math.min(1, (now - prev) / 1000);
    framing =
      quiet || Math.abs(framing - target) < 0.001
        ? target
        : framing + (target - framing) * (1 - Math.exp(-d * 10));
    const shot = target ? "full" : "bust";
    if (canvas.dataset.shot !== shot) canvas.dataset.shot = shot;
    prev = now;
    needs = false;
    px += (x - px) * delta;
    py += (y - py) * delta;
    const t = (now - offset) * 0.001;
    const middle = !data.celebration && !portrait && centred && space > 5.72;
    const wings = middle
      ? 0
      : (1 - framing) * clamp((centre + width * 0.5) / (0.73 * closeScale) - 1.167, 1.99, 10);
    const route = run(t, { ...data, wings, pose, acting: data.direction?.(), tx: px, ty: py, quiet });
    const prop = route.prop ?? (route.waiting ? "pending" : "");
    if (canvas.dataset.prop !== prop) canvas.dataset.prop = prop;
    if (canvas.dataset.action !== route.action) canvas.dataset.action = route.action;
    // The title and question never move. Track the stand within the
    // presenter's allocation, then return to the portrait for his line.
    const wide = framing;
    const hand = (1 - wide) * route.frame;
    const near = 1 - wide - hand;
    const over = route.scene * (1 - route.frame);
    const wideScale = Math.min(0.304, space / 12.981);
    // Ease in on the rail and the grip without moving the question.
    // Back off before he raises an object or turns to face the players.
    const contact = route.tool ? bridge(route.t, 0.433, 1.148, 1.946, 2.553) : 0;
    const compact = clamp((5.15 - space) / 1.44);
    const handScale = Math.min(0.504 + 0.043 * contact, space / (10.37 - (2.07 - 1.27 * compact) * contact));
    const reaction = route.present * (route.hostEnding ? 1 : data.curtain?.kind === "clean" ? 0.867 : 0.573);
    const shotSize = Math.min(
      closeScale,
      Math.max(0.499, Math.min(data.celebration ? 0.737 : 0.648, space / 6.765)),
    );
    const reactionSize = closeScale + (shotSize - closeScale) * reaction;
    const tall = route.tool === "katana" || route.tool === "kabuto";
    const show = route.reading && !tall ? over : 0;
    const close = reactionSize * (1 - (0.206 + 0.116 * compact) * over + (0.094 - 0.055 * compact) * show);
    const level =
      closeLevel +
      (tall ? 0.036 : 0.301) * over -
      0.152 * show +
      clamp((4.4 - space) * 0.315, 0, 0.421) * over +
      reaction * (0.366 - closeLevel);
    const centreHand = 2.72 + 0.293 * contact + clamp((5.06 - space) * 0.42, 0, 0.812);
    const footX = body.position.x * (1 - route.scene);
    const walk = clamp(Math.abs(footX) * 1.6);
    actor.scale.setScalar(close * near + wideScale * wide + handScale * hand);
    actor.position.x =
      centre -
      focusX * wideScale * wide +
      centreHand * handScale * hand -
      near * close * (footX * 0.6 * walk - 0.171 * over);
    actor.position.y =
      level * near +
      wideScale * 3.71 * wide +
      handScale * (1.985 + (route.tool === "kabuto" ? -0.137 : 0.123) * contact) * hand;
    actor.rotation.x = 0.114 * wide + (0.203 + 0.216 * contact) * hand;
    actor.rotation.y = -(0.108 + 0.04 * contact) * hand;
    deck.visible = wide > 0.892 || (hand > 0.025 && handScale < 0.288);
    // Keep a wide lobby portrait clean without affecting the active prop.
    if (middle) {
      // A closer seat on a wide backdrop keeps the decorative table
      // clear of the gesture even in a short central player card.
      const mid = Math.min(0.517, space / 11.747);
      const rest = near * (1 - route.scene);
      actor.scale.x = actor.scale.y = actor.scale.z = actor.scale.x + rest * (mid - close);
      actor.position.y += rest * (1.027 - level);
      actor.position.x += rest * 2.365 * mid;
      actor.rotation.x += rest * 0.125;
    }
    lastPose = pose;
    lastPhase = data.phase;
    lastTalk = talking;
    light.tick(data.phase, data.mood, t, d, quiet, width, actor.position.x, px);
    if (set) {
      light.cast(head, stage.table.base);
      set.scenery.position.x = light.wind.w * -0.188;
      set.scenery.position.y = quiet ? 0 : py * 0.119;
      set.porch.position.x = light.wind.w * -0.041;
      set.lamps.forEach((l, i) => {
        l.rotation.z = quiet ? 0 : 0.112 * Math.sin(t * 1.611 + i * 2.7) + px * 0.027;
        const x = l.visible
          ? l.position.x + set!.porch.position.x + 1.04 * l.scale.x * Math.sin(l.rotation.z)
          : width;
        const y = l.position.y - 1.04 * l.scale.y * Math.cos(l.rotation.z);
        light.lamps.setComponent(i * 2, x).setComponent(i * 2 + 1, y);
      });
    }
    sources.rim.intensity = 2.61 + light.cue.y * 2.39;
    sources.rim.position.x = -3.28 + light.wind.w * 0.686;
    sources.key.intensity = 2.25 - light.cue.x * 0.47;
    sources.fill.intensity = 1 + light.cue.x * 0.196;
    sources.hemi.intensity = 1.45 - light.cue.x * 0.543;
    leaves(quiet, w > 760);
    r.render(scene, camera);
    film.expose();
    previousFrame = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    const cost = performance.now() - before;
    cooldown = cost > 45 ? performance.now() + Math.min(talking ? 56 : 135, cost) : 0;
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
  };
  resize();
  // Keep the illustrated pose visible while the browser compiles the shaders.
  void r
    .compileAsync(scene, camera)
    .then(() => {
      if (alive) id = requestAnimationFrame(animate);
    })
    .catch(() => {
      if (alive) fail();
    });
  return () => {
    alive = false;
    cancelAnimationFrame(id);
    if (previousFrame) gl.deleteSync(previousFrame);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("blur", leave);
    canvas.removeEventListener("webglcontextlost", fail);
    reduce.removeEventListener("change", refreshMotion);
    ro.disconnect();
    io.disconnect();
    film.close();
    dispose(scene);
    if (!set) {
      tex?.dispose();
      ink?.dispose();
      for (const lamp of lanterns) dispose(lamp);
    }
    r.dispose();
  };
}
