import type { Box, CoinPose } from "../../lib/placement.ts";

// Project every joist and mote towards the same vanishing point as the
// falling gold. Distances are in units of eye height above the opening.
export function project(x: number, y: number, depth: number) {
  const scale = 1 / (1 + depth);
  return { x: 0.5 + (x - 0.5) * scale, y: 0.58 + (y - 0.58) * scale, scale };
}

// The seam opens first. Coins nearer the hinges ride the doors for longer.
// A single perspective governs the tumbling gold, the walls and the dust.
export function freeFall(coin: CoinPose, rect: Box, age: number) {
  const x = (coin.x - rect.x) / rect.w;
  const y = (coin.y - rect.y) / rect.h;
  const u = Math.max(0, age - 0.097 - 0.395 * Math.abs(x - 0.5) - (coin.id % 7) * 0.019);
  if (u >= 1.08) return false;
  const tumble = u * (1.1 + (coin.id % 5) * 0.12);
  const drift = 0.21 * u * Math.sin(coin.id * 3.73);
  const p = project(x + drift, y + 0.28 * u * Math.cos(coin.id * 2.56), 11.6 * u * u);
  coin.x = rect.x + p.x * rect.w;
  coin.y = rect.y + p.y * rect.h;
  coin.w *= p.scale;
  coin.angle += (coin.id % 2 ? 3.71 : -4.13) * tumble;
  coin.tilt += 6.63 * tumble;
  coin.face = 0.76 * Math.sin(4.5 * tumble);
  coin.shade = Math.max(0, 1 - u / 1.08) ** 1.32;
  return true;
}

// The board is orthographic. Bake the shaft lining in its own perspective
// once, and share the painting across all apertures and both renderers.
export function shaftLining() {
  const sheet = document.createElement("canvas");
  const w = (sheet.width = 1024),
    h = (sheet.height = 512);
  const c = sheet.getContext("2d", { alpha: false })!;
  c.fillStyle = "#010107";
  c.fillRect(0, 0, w, h);
  const eye = project(0.5, 0.58, 0);
  c.translate(w * eye.x, h * eye.y);
  const ends = [
    [-w / 2, -h * eye.y],
    [w / 2, -h * eye.y],
    [w / 2, h * (1 - eye.y)],
    [-w / 2, h * (1 - eye.y)],
  ];
  // Timbers running down the walls, with a warm stripe on the upstream
  // edge of each plank. The lintel casts a shadow across the first span.
  ends.forEach(([x, y], i) => {
    const [u, v] = ends[(i + 1) % 4];
    const paint = c.createLinearGradient((x + u) / 2, (y + v) / 2, 0, 0);
    paint.addColorStop(0, "#0e080f");
    paint.addColorStop(0.058, "#653628");
    paint.addColorStop(0.21, "#39202a");
    paint.addColorStop(0.39, "#1a1524");
    paint.addColorStop(0.57, "#090b16");
    paint.addColorStop(0.77, "#010107");
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.lineTo(0, 0);
    c.fillStyle = paint;
    c.fill();
    const slats = i % 2 ? 10 : 20;
    for (let j = 0; j < slats; j++) {
      const beam = (start: number, end: number, ink: string) => {
        const a = (j + start) / slats,
          b = (j + end) / slats;
        c.beginPath();
        c.moveTo(x + (u - x) * a, y + (v - y) * a);
        c.lineTo(x + (u - x) * b, y + (v - y) * b);
        c.lineTo(0, 0);
        c.fillStyle = ink;
        c.fill();
      };
      beam(0, 1, (j + i) % 3 ? "#06031026" : "#01010b65");
      beam(0, 0.08, "#04020cb8");
      beam(0.08, 0.11, "#ffad6536");
      if (j % 4 === 0) {
        beam(0, 0.42, "#070510cf");
        beam(0.39, 0.42, "#c4794a63");
      }
    }
  });
  // Repeated spans are equally deep in world space. Brass ties and
  // lamplight give way to a cold glint, then disappear in the dark.
  for (let i = 0; i < 8; i++) {
    const { scale } = project(0, 0, 0.16 + i * 0.46);
    c.save();
    c.scale(scale, scale);
    const y = -h * eye.y;
    c.globalAlpha = Math.exp(-0.49 * i);
    const band = (ink: string, width: number, inset: number) => {
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.strokeRect(-w / 2 + inset, y + inset, w - 2 * inset, h - 2 * inset);
    };
    band("#030109", 26, 13);
    band(i ? "#614041" : "#7f3b22", 11, 6);
    band(i ? "#ab784f" : "#e29449", 2, 3);
    band("#271423", 7, 12);
    for (const x of [-449, -232, 232, 449]) {
      c.fillStyle = "#231723";
      c.fillRect(x - 15, y - 4, 30, 26);
      c.fillStyle = "#c17a3d";
      c.fillRect(x - 11, y - 4, 22, 3);
      c.fillStyle = "#ffca84";
      c.fillRect(x - 3, y + 6, 6, 5);
    }
    for (const sign of [-1, 1]) {
      for (const offset of [-0.28, 0.28]) {
        const x = sign * (w / 2 - 30),
          py = y + h * (0.5 + offset);
        const light = c.createRadialGradient(x, py, 1, x, py, 85);
        light.addColorStop(0, "#ffcd76");
        light.addColorStop(0.17, "#ff7027c4");
        light.addColorStop(0.5, "#ff462b4b");
        light.addColorStop(1, "#fc291800");
        c.fillStyle = light;
        c.fillRect(x - 85, py - 85, 170, 170);
        c.fillStyle = "#160910";
        c.fillRect(x - 9, py - 16, 18, 32);
        c.fillStyle = "#ffcf74";
        c.fillRect(x - 6, py - 11, 12, 22);
        c.fillStyle = "#fff3c9";
        c.fillRect(x - 3, py - 10, 5, 20);
      }
    }
    c.restore();
  }
  // Absorption in the shaft hides the last supports before the eye
  // could resolve their edges. Never draw a flat bottom.
  c.scale(w, h);
  const fog = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.47);
  fog.addColorStop(0, "#000004");
  fog.addColorStop(0.35, "#0205149f");
  fog.addColorStop(0.72, "#080d2323");
  fog.addColorStop(1, "#0b132800");
  c.fillStyle = fog;
  c.fillRect(-0.5, -0.58, 1, 1);
  return sheet;
}

// Loose gold leaf shaken off the engraving as the hinges give way.
// The same cue samples in both renderers and completely stops at rest.
export function dust(time: number, door: number, emit: (x: number, y: number, size: number) => void) {
  if (time <= 0 || time >= 1.89) return;
  for (let i = 0; i < 28; i++) {
    const t = time - door * 0.138 - 0.09 - ((i * 13) % 29) * 0.012;
    if (t <= 0 || t >= 1) continue;
    const k = i + door * 61;
    const p = project(0.5 + 0.47 * Math.sin(2.84 * k), 0.5 + 0.46 * Math.cos(4.65 * k), 6 * t * t);
    emit(p.x, p.y, Math.sin(Math.PI * t) * (0.7 + 0.25 * (i % 5)) * p.scale);
  }
}
