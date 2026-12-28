import { rally, titlePose, type Call } from "../../lib/opening";
import type { Box } from "../../lib/placement";
import { series } from "./brush";

// Original cut-brush capitals. The same outlines form the extruded solids,
// the burnt ink below them and the relief print on a 2D board. Y points up.
type Cut = [number, number][];
type Letter = { form: Cut; hole?: Cut };
const strokes: Record<string, Letter> = {
  À: {
    form: [
      [0, 0],
      [8, 14],
      [32, 91],
      [27, 100],
      [64, 100],
      [61, 92],
      [85, 15],
      [94, 0],
      [57, 0],
      [59, 9],
      [55, 23],
      [33, 23],
      [29, 7],
      [32, 0],
    ],
    hole: [
      [36, 40],
      [52, 40],
      [44, 72],
    ],
  },
  V: {
    form: [
      [0, 101],
      [39, 101],
      [34, 92],
      [48, 32],
      [65, 93],
      [61, 101],
      [93, 101],
      [86, 88],
      [56, -1],
      [32, -1],
      [7, 88],
    ],
  },
  O: {
    form: [
      [2, 78],
      [15, 96],
      [43, 104],
      [69, 99],
      [84, 83],
      [86, 27],
      [75, 7],
      [49, -2],
      [20, 1],
      [4, 16],
    ],
    hole: [
      [28, 78],
      [29, 26],
      [37, 16],
      [53, 18],
      [60, 26],
      [59, 76],
      [50, 86],
      [37, 85],
    ],
  },
  U: {
    form: [
      [0, 100],
      [39, 100],
      [33, 92],
      [33, 27],
      [43, 17],
      [54, 19],
      [60, 28],
      [60, 91],
      [54, 100],
      [88, 100],
      [82, 90],
      [82, 25],
      [74, 8],
      [54, -1],
      [29, 0],
      [11, 12],
      [6, 26],
      [6, 90],
    ],
  },
  S: {
    form: [
      [77, 102],
      [73, 69],
      [61, 81],
      [37, 84],
      [27, 79],
      [28, 70],
      [65, 52],
      [77, 42],
      [78, 21],
      [64, 5],
      [42, -2],
      [15, 2],
      [4, -1],
      [4, 31],
      [17, 20],
      [42, 16],
      [53, 23],
      [52, 32],
      [16, 49],
      [5, 60],
      [4, 80],
      [16, 95],
      [37, 103],
      [65, 99],
    ],
  },
  D: {
    form: [
      [0, 100],
      [46, 100],
      [71, 94],
      [85, 75],
      [85, 29],
      [75, 10],
      [54, 0],
      [0, 0],
      [6, 11],
      [6, 89],
    ],
    hole: [
      [32, 83],
      [32, 18],
      [48, 18],
      [59, 30],
      [59, 71],
      [48, 83],
    ],
  },
  E: {
    form: [
      [0, 100],
      [65, 100],
      [75, 104],
      [71, 74],
      [57, 82],
      [32, 82],
      [32, 61],
      [50, 61],
      [62, 67],
      [60, 38],
      [50, 43],
      [32, 43],
      [32, 18],
      [59, 18],
      [78, 30],
      [71, -1],
      [0, -1],
      [6, 10],
      [6, 90],
    ],
  },
  M: {
    form: [
      [0, 100],
      [40, 100],
      [54, 54],
      [71, 100],
      [107, 100],
      [100, 91],
      [101, 10],
      [108, 0],
      [69, 0],
      [76, 10],
      [75, 66],
      [55, 12],
      [45, 12],
      [28, 67],
      [26, 10],
      [32, 0],
      [0, 0],
      [6, 10],
      [8, 89],
    ],
  },
  I: {
    form: [
      [0, 100],
      [43, 100],
      [34, 90],
      [34, 10],
      [42, 0],
      [0, 0],
      [8, 11],
      [8, 90],
    ],
  },
  R: {
    form: [
      [0, 100],
      [57, 100],
      [76, 92],
      [83, 75],
      [80, 56],
      [64, 45],
      [82, 11],
      [93, -1],
      [60, -1],
      [42, 37],
      [32, 37],
      [32, 10],
      [39, 0],
      [0, 0],
      [6, 10],
      [6, 90],
    ],
    hole: [
      [32, 83],
      [32, 54],
      [46, 54],
      [56, 62],
      [56, 76],
      [48, 83],
    ],
  },
  "!": {
    form: [
      [2, 97],
      [38, 103],
      [31, 55],
      [26, 33],
      [9, 30],
    ],
  },
  T: {
    form: [
      [0, 73],
      [3, 103],
      [16, 100],
      [74, 100],
      [87, 103],
      [83, 73],
      [72, 81],
      [56, 81],
      [56, 10],
      [64, 0],
      [21, 0],
      [29, 10],
      [29, 81],
      [13, 81],
    ],
  },
  N: {
    form: [
      [0, 100],
      [33, 100],
      [65, 43],
      [64, 91],
      [58, 100],
      [92, 100],
      [86, 90],
      [85, -1],
      [64, -1],
      [27, 59],
      [29, 11],
      [36, 0],
      [0, 0],
      [6, 10],
      [6, 90],
    ],
  },
};
const accent: Letter = {
  form: [
    [12, 128],
    [42, 128],
    [55, 110],
    [37, 110],
  ],
};
const dot: Letter = {
  form: [
    [5, 12],
    [10, 21],
    [24, 22],
    [31, 13],
    [27, 1],
    [14, -3],
    [5, 2],
  ],
};
export function inscription(final: boolean) {
  const outlines: Letter[] = [];
  let pen = 0;
  for (const glyph of rally(final)) {
    if (glyph === " ") {
      pen += 28;
      continue;
    }
    const cut = strokes[glyph];
    const shifted = (p: Cut): Cut => p.map(([x, y]) => [x + pen + 0.052 * y, y - 50]);
    for (const g of glyph === "À" ? [cut, accent] : glyph === "!" ? [cut, dot] : [cut]) {
      outlines.push({ form: shifted(g.form), hole: g.hole && shifted(g.hole) });
    }
    pen += Math.max(...cut.form.map((p) => p[0])) + 9;
  }
  const span = pen - 4;
  for (const entry of outlines)
    for (const path of [entry.form, entry.hole]) {
      if (path) for (const point of path) point[0] -= span / 2;
    }
  return { outlines, span };
}

function trace(final: boolean) {
  const { outlines, span } = inscription(final);
  const title = new Path2D();
  for (const entry of outlines)
    for (const path of [entry.form, entry.hole]) {
      if (!path) continue;
      path.forEach(([x, y], i) => {
        if (!i) title.moveTo(x, y);
        else title.lineTo(x, y);
      });
      title.closePath();
    }
  return { title, span };
}

// Streaks of vermilion and gold, with split bristles and two kiku seals.
function crest(c: CanvasRenderingContext2D, x: number) {
  c.save();
  c.translate(x, 128);
  c.fillStyle = "#48110c";
  c.strokeStyle = "#f1b347";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 49, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#ffcc5d";
  for (let i = 0; i < 14; i++) {
    c.rotate(Math.PI / 7);
    c.beginPath();
    c.ellipse(0, -26, 4.7, 14, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#fff6bb";
  c.beginPath();
  c.arc(0, 0, 8, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
export function paintBanner(final: boolean, flat = false) {
  const page = document.createElement("canvas");
  page.width = 2048;
  page.height = 256;
  const c = page.getContext("2d")!,
    r = series(1947);
  const stroke = (x: number, y: number, w: number, h: number, bend: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w * 0.42, y - bend, x + w, y - 4);
    c.lineTo(x + w - 4, y + h - 5);
    c.quadraticCurveTo(x + w * 0.57, y + h - bend, x - 6, y + h);
    c.fill();
  };
  const paint = (left: number, right: number, y: number, h: number, colors: string[], rough: number) => {
    for (let i = 0; i < 180; i++) {
      const v = i / 180;
      const edge = 0.45 + Math.abs(v - 0.5) * 1.12;
      const x = left + r() * rough * edge,
        vary = r() * rough * edge;
      stroke(
        x,
        y + v * h,
        2048 - right - x - vary,
        ((0.6 + r() * 3.8) * h) / 80,
        5 + r() * 17,
        colors[i % colors.length],
      );
    }
  };
  paint(15, 9, 38, 195, ["#1b0e13", "#211018", "#0e0a12", "#291016"], 211);
  paint(20, 25, 48, 164, ["#671510", "#d83a14", "#a4180c", "#9f100c", "#891e0f"], 240);
  paint(64, 68, 64, 139, ["#9a1106", "#ad2014", "#bd2211", "#bb1b09", "#c73014"], 158);
  for (const y of [45, 213])
    for (let i = 0; i < 13; i++) {
      const x = 28 + r() * 158;
      stroke(
        x,
        y + 13 * r(),
        1958 - r() * 118 - x,
        r() * 2.9,
        6 + 12 * r(),
        i % 3 ? "#efb644a8" : "#fff7baa4",
      );
    }
  for (let i = 0; i < 590; i++) {
    const x = r() * 2048,
      y = 5 + r() * 244;
    if (x > 198 && x < 1850 && y > 59 && y < 194) continue;
    c.fillStyle = i % 4 ? "#f6b942" : "#fff4c4";
    c.fillRect(x, y, 0.87 + r() ** 3 * 9, 0.67 + 2.7 * r());
  }
  for (const x of [126, 1922]) crest(c, x);
  const { title, span } = trace(final);
  c.translate(1024, 126);
  c.scale(1626 / span, -1.47);
  c.lineJoin = "round";
  c.fillStyle = "#150a11";
  c.strokeStyle = "#1d0c0b";
  c.lineWidth = 12;
  c.translate(1, -5);
  c.fill(title, "evenodd");
  c.stroke(title);
  if (flat) {
    c.translate(-1, 5);
    for (let y = -6; y <= 0; y += 3) {
      c.save();
      c.translate(0, y);
      c.lineWidth = 5;
      c.strokeStyle = y === 0 ? "#9f4b10" : "#531806";
      c.stroke(title);
      c.restore();
    }
    const gold = c.createLinearGradient(0, -50, 0, 50);
    gold.addColorStop(0, "#e67b13");
    gold.addColorStop(0.33, "#ffcf64");
    gold.addColorStop(0.55, "#ffe99a");
    gold.addColorStop(0.58, "#fff7c9");
    gold.addColorStop(1, "#ffffed");
    c.fillStyle = gold;
    c.fill(title, "evenodd");
    c.lineWidth = 1.6;
    c.strokeStyle = "#fff4b1";
    c.stroke(title);
  }
  return page;
}

export function printCall(c: CanvasRenderingContext2D) {
  let card: HTMLCanvasElement | undefined;
  let previous = false;
  return (boxes: Box[], call?: Call) => {
    if (!call || !boxes.length) return;
    if (!card || previous !== call.final) {
      card = paintBanner(call.final, true);
      previous = call.final;
    }
    const { x, y, w, h, angle } = titlePose(boxes, call);
    c.save();
    c.globalAlpha = call.fade;
    c.translate(x, y);
    c.rotate(-angle);
    c.drawImage(card, -w / 2, -h / 2, w, h);
    c.restore();
  };
}
