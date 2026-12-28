import { printCall } from "./edict";
import type { Box, Draw } from "../../lib/placement";
export function paper(canvas: HTMLCanvasElement, wake: () => void): Draw {
  const ctx = canvas.getContext("2d")!;
  const title = printCall(ctx);
  const texture = new Image(),
    coin = new Image();
  texture.onload = wake;
  coin.onload = wake;
  texture.src = "/trappes.webp";
  coin.src = "/koban-or.webp";
  let pits: Box[] = [],
    bank: Box | undefined;
  canvas.dataset.render = "2d";
  const rect = (b: Box, c: string, i = 0) => {
    ctx.fillStyle = c;
    ctx.fillRect(b.x + i, b.y + i, b.w - 2 * i, b.h - 2 * i);
  };
  return {
    resize(w, h, rects, reserve, ratio) {
      pits = rects;
      bank = reserve;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.imageSmoothingQuality = "high";
    },
    render(frame) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pits.forEach((b, i) => {
        const edge = Math.max(2, Math.min(6, b.w * 0.024));
        rect(b, "#421a14");
        rect(b, i === frame.hover ? "#fff0ab" : i === frame.winning ? "#94e6b9" : "#d3a454", edge * 0.36);
        rect(b, "#32191a", edge);
        rect(b, "#724826", edge + 2);
        rect(b, "#18111f", edge + 3);
        rect(b, "#0e0a12", edge * 2 + 3);
        const w = b.w / 2 - edge * 1.72,
          h = b.h - edge * 3;
        const t = Math.cos(frame.doors[i] * 1.47);
        const tw = texture.naturalWidth / 4,
          th = texture.naturalHeight / 2;
        for (const j of [0, 1]) {
          const x = j ? b.x + b.w - edge * 1.5 - w * t : b.x + edge * 1.5;
          if (tw)
            ctx.drawImage(
              texture,
              ((i % 2) * 2 + j) * tw,
              i > 1 ? th : 0,
              tw,
              th,
              x,
              b.y + edge * 1.5,
              w * t,
              h,
            );
          ctx.strokeStyle = "#af762f";
          ctx.strokeRect(x, b.y + 1.5 * edge, w * t, h);
          for (const y of [0.274, 0.726]) {
            const l = j ? b.x + b.w - edge * 2.41 : b.x + edge * 0.51;
            ctx.fillStyle = "#7e461b";
            ctx.fillRect(l, b.y + b.h * y - edge * 1.77, edge * 2, edge * 3.54);
            ctx.fillStyle = "#f1ce7b";
            ctx.fillRect(l + 0.72, b.y + b.h * y - edge * 1.523, edge * 1.23, edge * 3.046);
          }
        }
      });
      if (bank) {
        rect(bank, "#371818");
        rect(bank, "#bc874a", 2);
        rect(bank, "#331e21", 4);
        ctx.fillStyle = "#9f632f";
        for (let i = 1; i < 10; i++) ctx.fillRect(bank.x + (bank.w * i) / 10, bank.y + 7, 1, bank.h - 14);
      }
      for (const c of frame.coins.slice().sort((a, b) => a.layer - b.layer)) {
        ctx.save();
        ctx.globalAlpha = c.shade;
        ctx.translate(c.x, c.y);
        ctx.rotate(-c.angle);
        ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(c.tilt))));
        ctx.shadowColor = "#140a08";
        ctx.shadowOffsetY = 3;
        ctx.shadowBlur = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, c.w * 0.5, c.w * 0.818, 0, 0, 2 * Math.PI);
        ctx.fillStyle = "#e8aa2f";
        ctx.fill();
        ctx.clip();
        if (coin.naturalWidth) ctx.drawImage(coin, -c.w * 0.573, -c.w * 0.867, c.w * 1.146, c.w * 1.734);
        ctx.restore();
      }
      title(pits, frame.call);
      canvas.dataset.ready = "true";
    },
    close() {
      texture.onload = null;
      coin.onload = null;
    },
  };
}
