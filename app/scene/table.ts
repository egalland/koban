import { callAt, callLength, rally } from "../../lib/opening";
import type { Box, Field, Frame, Draw, CoinPose } from "@/lib/placement";
import { clip, rested, box } from "../../lib/placement";
import { ended, type Point, type Phase } from "../../lib/types";
import { lacquer } from "./lacquer";
import { paper } from "./paper";
import { freeFall } from "./shaft";

const mix = (from: number, to: number, d: number) => from + (to - from) * d;
const curve = (x: number) => 1 - Math.pow(1 - clip(x), 3);

export function table(canvas: HTMLCanvasElement, latest: () => Field) {
  const root = canvas.parentElement!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let wake = true,
    dead = false;
  let finger = 0.43;
  const track = (e: PointerEvent) => {
    if (reduced.matches || e.pointerType === "touch") return;
    const rect = surface.getBoundingClientRect();
    if (e.clientY < rect.top || e.clientY > rect.bottom || rect.width <= 0) return;
    const u = clip((e.clientX - rect.left) / rect.width);
    if (Math.abs(finger - u) < 0.008) return;
    finger = u;
    finish = Math.max(finish, performance.now() + 165);
  };
  const invalidate = () => {
    wake = true;
  };
  reduced.addEventListener("change", invalidate);
  let draw: Draw,
    surface = canvas;
  const flat = () => {
    draw?.close();
    if (surface !== canvas) surface.remove();
    surface = document.createElement("canvas");
    surface.className = canvas.className;
    surface.ariaHidden = "true";
    root.insertBefore(surface, canvas);
    canvas.style.visibility = "hidden";
    draw = paper(surface, invalidate);
  };
  try {
    draw = lacquer(canvas, invalidate, latest().view.game.n === 8);
  } catch {
    flat();
  }
  let width = 0,
    height = 0,
    ratio = 1;
  let boxes: Box[] = [],
    bank: Box | undefined,
    targets: Record<string, Box> = {};
  let resize = true,
    visible = true;
  const measure = () => {
    const r = surface.getBoundingClientRect();
    width = r.width;
    height = r.height;
    if (!width || !height) return;
    boxes = Array.from(root.querySelectorAll<HTMLElement>(".pit"), (node) =>
      box(node.getBoundingClientRect(), r),
    );
    const reserve = root.querySelector<HTMLElement>(".treasury");
    bank = reserve ? box(reserve.getBoundingClientRect(), r) : undefined;
    targets = {};
    for (const node of root.querySelectorAll<HTMLElement>("[data-zone]"))
      targets[node.dataset.zone!] = box(node.getBoundingClientRect(), r);
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1500000 / (width * height)));
    draw.resize(width, height, boxes, bank, ratio);
    resize = false;
    wake = true;
  };
  const lost = () => {
    if (!dead) {
      flat();
      resize = true;
    }
  };
  canvas.addEventListener("webglcontextlost", lost);
  const changed = () => {
    resize = true;
  };
  const ro = new ResizeObserver(changed);
  ro.observe(root);
  const observePits = () => {
    ro.disconnect();
    ro.observe(root);
    root.querySelectorAll<HTMLElement>(".pit,.treasury").forEach((node) => ro.observe(node));
  };
  const io = new IntersectionObserver((events) => {
    visible = events[0].isIntersecting;
    wake = true;
  });
  io.observe(canvas);
  const coords = (p: Point) => {
    const z = targets[p.zone];
    if (!z) return;
    return { x: z.x + z.w * p.x, y: z.y + z.h * p.y };
  };
  const frame: Frame = { doors: [], winning: -1, coins: [], time: 0, emphasis: 0, hover: -2 };
  let id = 0,
    previous = 0,
    stamp = "",
    phase: Phase = "lobby",
    round = "",
    changedAt = 0,
    callStart = -Infinity,
    usedAt = Infinity,
    finish = 0,
    drag = "",
    hover = -2;
  root.addEventListener("pointermove", track, { passive: true });
  const moved = new Map<number, { start: number; initial: CoinPose }>();
  const last = new Map<number, CoinPose>();
  const types = new Map<number, string>();
  function animate(now: number) {
    if (dead) return;
    id = requestAnimationFrame(animate);
    if (!visible || document.hidden || root.hidden) return;
    const field = latest(),
      { view: v, local } = field,
      g = v.game;
    const quiet = reduced.matches;
    if (quiet && moved.size) moved.clear();
    if (g.phase !== phase || round !== g.round) {
      const elapsed = Math.max(0, v.now - g.since);
      // Start on the same incoming phase as the line, even after an
      // early validation. A reconnect late in the round stays unobtrusive.
      callStart = g.phase === "bet" && elapsed < 1450 ? now - (phase === "think" ? 0 : elapsed) : -Infinity;
      usedAt = Infinity;
      if (round !== g.round || ended(g.phase) !== ended(phase)) observePits();
      phase = g.phase;
      moved.clear();
      changedAt = now;
      resize = true;
      finish = Math.max(now + (ended(phase) ? 1900 : 330), callStart + 1000 * callLength(g.n === 8) + 60);
      if (round !== g.round) {
        round = g.round;
        moved.clear();
        types.clear();
        last.clear();
      }
    }
    if (resize) measure();
    if (!width || !height || !boxes.length) return;
    const hands = g.hands || [];
    const signature = String(v.version);
    if (signature !== stamp || hover !== field.hover || drag !== (local?.grip || "")) {
      stamp = signature;
      hover = field.hover;
      drag = local?.grip || "";
      finish = Math.max(finish, now + 415);
    }
    const t = (now - changedAt) * 0.001;
    const idle =
      !wake &&
      !hands.length &&
      !local &&
      !moved.size &&
      now > finish &&
      previous > finish &&
      phase !== "suspense";
    if (idle) {
      if (quiet || !(phase === "think" || phase === "bet") || now - previous < 49) return;
      if (t % 8.64 > 2.22 && ((previous - changedAt) * 0.001) % 8.64 > 2.22) return;
    }
    if (!wake && now - previous < (local ? 10 : hands.length ? 16 : 21)) return;
    const step = 1 - Math.exp(-Math.min((now - previous) * 0.018, 2));
    previous = now;
    wake = false;
    const done = ended(phase);
    const items = new Map<number, { i: number; own: boolean; x: number; y: number }>();
    const inAir = (field.carrying ??= []);
    inAir.length = 0;
    const carry = (point: Point, ids: number[], own: boolean, player: string) => {
      const pos = coords(point);
      if (!pos) return;
      if (phase === "bet" && !quiet && ids.length)
        inAir.push({
          x: clip(pos.x / width),
          y: clip(pos.y / height),
          amount: ids.length / Math.max(1, g.total),
          seat: v.people.findIndex((p) => p.id === player),
        });
      ids.forEach((id, i) => items.set(id, { ...pos, i, own }));
    };
    for (const hand of hands) {
      if (hand.player === v.me && local?.grip === hand.grip) continue;
      const pointer = v.cursors.find((q) => q.player === hand.player && q.grip === hand.grip);
      carry(pointer || hand.point, hand.ids, false, hand.player);
    }
    if (local && !done && phase === "bet") {
      const real = hands.find((h) => h.grip === local.grip && h.player === v.me);
      carry(local.point, real?.ids || local.ids, true, v.me);
    }
    if (inAir.length > 1) inAir.sort((a, b) => a.seat - b.seat);
    const age = (now - callStart) / 1000;
    if (local || hands.length || g.piles.some(Boolean)) usedAt = Math.min(usedAt, age);
    frame.call = callAt(age, g.n === 8, quiet, usedAt);
    const line = frame.call ? rally(frame.call.final) : "";
    if (surface.dataset.call !== line) surface.dataset.call = line;
    frame.winning = done ? g.correct : -1;
    frame.occupied = g.piles.map((n) => n > 0);
    frame.time = quiet ? 0 : t;
    frame.emphasis =
      phase === "suspense" ? (quiet ? 0.24 : 0.56 + 0.44 * Math.sin(t * 8)) : done ? curve(t * 1.6) : 0;
    frame.hover = hover;
    const light = inAir.length ? inAir.reduce((sum, h) => sum + h.x, 0) / inAir.length : finger;
    frame.focus = quiet ? 0.43 : mix(frame.focus ?? 0.43, light, step);
    frame.doors = boxes.map((_, i) =>
      done && g.correct !== i ? (quiet ? 1 : curve((t - i * 0.138 - 0.074) / 0.662)) : 0,
    );
    const coins: CoinPose[] = [];
    for (let id = 0; id < g.pieces.length; id++) {
      const piece = g.pieces[id],
        z = piece.zone;
      const rect = z === -1 ? bank : boxes[z];
      if (!rect) continue;
      const item = items.get(id);
      const pose = rested(g, id, rect);
      const f: CoinPose = { ...pose, id, float: 0, tilt: pose.tilt ?? 0.29, face: 0, shade: 1 };
      const prev = last.get(id);
      const kind = item ? "up" : z + "-" + (piece.heap?.join(":") ?? piece.slot);
      if (item) {
        moved.delete(id);
        // A loose handful narrows towards the fingertips. Keep the centre
        // close to the cursor even when both partners lift large amounts.
        const theta = item.i * 2.4 + id * 0.26;
        const spread = Math.sqrt(item.i) * 0.125;
        const w = Math.min(width / 11, Math.max(31, Math.min(49, height * 0.143)));
        const x = clip(item.x + Math.cos(theta) * w * spread, w * 0.6, width - w * 0.6);
        const y = clip(
          item.y - w * (0.25 + 0.66 * spread * Math.sin(theta) + item.i * 0.013),
          0.851 * w,
          height - w * 0.852,
        );
        const ease = quiet || item.own || !prev ? 1 : step;
        f.x = mix(prev?.x ?? x, x, ease);
        f.y = mix(prev?.y ?? y, y, ease);
        f.angle = -0.184 + Math.sin(theta) * 0.48 + (quiet ? 0 : Math.sin(now * 0.004 + theta) * 0.081);
        f.w = w;
        f.layer = 51 + item.i;
        f.float = 1;
        f.tilt = quiet ? 0.15 : 0.175 + Math.sin(now * 0.005) * 0.137;
      } else if (done && z !== g.correct) {
        if (quiet || !freeFall(f, rect, t - z * 0.138)) continue;
      } else if (!quiet) {
        if (prev && types.get(id) !== kind) moved.set(id, { start: now, initial: prev });
        const motion = moved.get(id);
        if (motion) {
          const a = motion.initial;
          const delay = z < 0 ? 0 : Math.min(92, f.layer * 2.5) + (id % 4) * 6;
          const age = Math.max(0, now - motion.start - delay);
          const u = clip(age / 216);
          const q = curve(u);
          const end = clip((age - 216) / 114);
          const tap = z < 0 ? 0 : Math.sin(Math.PI * end) * (1 - end);
          const hump = Math.sin(Math.PI * u);
          f.x = mix(a.x, f.x, q) + tap * f.w * 0.087 * Math.cos(id);
          f.y = mix(a.y, f.y, q) - hump * Math.min(31, height * 0.1) - tap * f.w * 0.24;
          f.w = mix(a.w, f.w, q) + hump * 5;
          f.angle = mix(a.angle, f.angle, q) + (hump * 0.39 + tap * 0.16) * Math.sin(id * 1.84);
          f.tilt = mix(a.tilt, f.tilt, u) + hump * 0.43 + tap * 0.17;
          f.float = 1 - u;
          if (u < 1) f.layer = 51 + f.layer;
          if (end === 1 || (z < 0 && u === 1)) moved.delete(id);
        }
        if (done && t < 1.6) {
          f.y -= Math.sin(clip((t - 0.58 - (id % 5) * 0.032) / 0.48) * Math.PI) * 6;
        }
      }
      last.set(id, f);
      types.set(id, kind);
      coins.push(f);
    }
    frame.coins = coins;
    draw.render(frame);
  }
  id = requestAnimationFrame(animate);
  return () => {
    dead = true;
    cancelAnimationFrame(id);
    ro.disconnect();
    reduced.removeEventListener("change", invalidate);
    root.removeEventListener("pointermove", track);
    io.disconnect();
    draw.close();
    if (surface !== canvas) surface.remove();
    canvas.style.removeProperty("visibility");
    canvas.removeEventListener("webglcontextlost", lost);
  };
}
