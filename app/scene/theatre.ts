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
  const n = small ? 8 : 16;
  const phys = w + 1,
    aspect = phys / 4.61;
  const crop = 1;
  const fraction = clamp(aspect / 3, 0.61, 1);
  const side = clamp(aspect / 3, 1, 1.76);
  const u = (t: number) => {
    const step = Math.min(t, 1 - t);
    const dist = step < 0.194 ? step * side : 0.194 * side + ((0.5 - 0.194 * side) * (step - 0.194)) / 0.306;
    return 0.5 + ((t < 0.5 ? dist : 1 - dist) - 0.5) * fraction;
  };
  for (let i = 0; i < n; i++) {
    const start = -phys / 2 + (phys * i) / n,
      x = start + phys / n,
      z = -3.52 + (i % 2 ? 0.445 : 0),
      z2 = -7.04 + 0.445 - z;
    const shade = i % 2 ? 0.81 : 1;
    points.push(start, -2.32, z, x, -2.32, z2, start, 2.32, z, x, 2.32, z2);
    const id = i * 4;
    tri.push(id, id + 1, id + 2, id + 2, id + 1, id + 3);
    const a = u(i / n),
      b = u((i + 1) / n);
    uv.push(a, 0.5 - crop * 0.5, b, 0.5 - crop * 0.5, a, 0.5 + crop * 0.5, b, 0.5 + crop * 0.5);
    for (const t of [0.86, 0.86, 1, 1]) colors.push(t * shade, t * shade, t * shade);
    box(scenery, "=#7a4926", start, 0, z + 0.003, 0.017, 4.7, 0.018);
    for (const y of [-1.53, 1.72]) box(scenery, gold, start, y, z + 0.016, 0.041, 0.241, 0.026);
  }
  mesh(scenery, geometry(points, tri, colors, uv), ink);
  const porch = group(p, 0, 0, -1.56);
  // Joinery, crossbars and gilt caps.
  box(porch, black, 0, -1.996, 0, w + 1, 0.47, 0.251);
  box(porch, red, 0, -1.882, 0.151, w + 1, 0.089, 0.133);
  box(porch, gold, 0, -1.79, 0.188, w + 1, 0.033, 0.074);
  box(porch, black, 0, -1.448, 0, w + 1, 0.136, 0.184);
  box(porch, red, 0, -1.39, 0.098, w + 1, 0.122, 0.11);
  box(porch, gold, 0, -1.309, 0.065, w + 1, 0.031, 0.108);
  for (let i = 0; i <= Math.ceil(w); i++) {
    const x = i - w / 2;
    box(porch, black, x, -1.664, 0, 0.105, 0.493, 0.122);
    if (i % 3 === 0) {
      box(porch, red, x, -1.48, 0.174, 0.198, 0.942, 0.198);
      ball(porch, gold, x, -1.017, 0.166, 0.126, 0.23, 0.13);
      box(porch, black, x, -1.17, 0.166, 0.271, 0.111, 0.251);
    }
  }
  for (const s of [-1, 1]) {
    const x = (w / 2 - 0.138) * s;
    disk(porch, red, x, 0, 0.563, 0.239, 0.278, 5);
    for (const y of [-1.471, -1.298, 1.923]) {
      disk(porch, black, x, y, 0.565, 0.298, 0.298, 0.142);
      disk(porch, gold, x, y + 0.056, 0.565, 0.302, 0.302, 0.027);
    }
  }
  box(porch, black, 0, 2.077, 0, w + 1, 0.23, 0.52);
  box(porch, gold, 0, 1.968, 0.285, w + 1, 0.027, 0.039);
  const scale = small ? clamp(w / 11.9, 0.45, 0.87) : 1;
  lamps.forEach((lamp, i) => {
    lamp.position.x = (i ? 1 : -1) * (w / 2 - 0.138 - 0.614 * scale);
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
  const { actor, run, body } = genzo(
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
        "/vagues.webp",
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
  const bg = group(scene);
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
    const s = clamp((a.width * scale) / 4.326, portrait ? 0.762 : 0.65, 0.897);
    closeLevel = Math.min(0.195, 1.99 - 2.009 * s, 3.04 * s - 2.12);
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
    const route = run(t, { ...data, pose, acting: data.direction?.(), tx: px, ty: py, quiet });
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
    const handScale = Math.min(0.504 + 0.069 * contact, space / (10.314 - 3.414 * contact));
    const reaction = route.present * (route.hostEnding ? 1 : data.curtain?.kind === "clean" ? 0.867 : 0.573);
    const shotSize = Math.min(closeScale, Math.max(0.499, Math.min(0.648, space / 6.765)));
    const reactionSize = closeScale + (shotSize - closeScale) * reaction;
    const tall = route.tool === "katana" || route.tool === "kabuto";
    const show = route.reading && !tall ? over : 0;
    const close = reactionSize * (1 - 0.222 * over + 0.099 * show);
    const level = closeLevel + (tall ? 0.036 : 0.301) * over - 0.152 * show + reaction * (0.366 - closeLevel);
    const centreHand = 2.631 + 0.102 * contact;
    const footX = body.position.x * (1 - route.scene);
    const walk = clamp(Math.abs(footX) * 1.6);
    actor.scale.setScalar(close * near + wideScale * wide + handScale * hand);
    actor.position.x =
      centre -
      focusX * wideScale * wide +
      centreHand * handScale * hand -
      near * close * (footX * 0.6 * walk - 0.171 * over);
    actor.position.y = level * near + wideScale * 3.71 * wide + handScale * (1.985 + 0.067 * contact) * hand;
    actor.rotation.x = 0.114 * wide + (0.186 - 0.053 * contact) * hand;
    actor.rotation.y = -(0.108 + 0.014 * contact) * hand;
    deck.visible = wide > 0.892 || (hand > 0.025 && handScale < 0.288);
    // Keep a wide lobby portrait clean without affecting the active prop.
    if (!portrait && centred && space > 5.72) {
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
      set.scenery.position.x = light.wind.w * -0.188;
      set.scenery.position.y = quiet ? 0 : py * 0.119;
      set.porch.position.x = light.wind.w * -0.041;
      set.lamps.forEach((l, i) => {
        l.rotation.z = quiet ? 0 : 0.112 * Math.sin(t * 1.611 + i * 2.7) + px * 0.027;
        const x = l.position.x + set!.porch.position.x + 1.04 * l.scale.x * Math.sin(l.rotation.z);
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
