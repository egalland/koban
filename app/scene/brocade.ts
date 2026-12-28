import * as T from "three";
import { series } from "./brush";
import { turn } from "./form";

// Textiles and glaze are designed in each object's own UV coordinates.
// No network or font dependencies, including when rendering the fallback.
export function textile(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const page = document.createElement("canvas");
  page.width = width;
  page.height = height;
  const g = page.getContext("2d")!;
  g.lineJoin = "round";
  g.lineCap = "round";
  paint(g);
  const texture = new T.CanvasTexture(page);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
type C = CanvasRenderingContext2D;

// Broad warm reflections from one side of the stage, a strip of cold
// daylight on the other. The coat is driven by the *reflected* direction,
// so highlights follow relief and move as the object turns in the hand.
export function glaze(options: T.MeshPhongMaterialParameters) {
  const coat = new T.MeshPhongMaterial(options);
  coat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 eyeRay = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
      vec3 mirrorRay = reflect(-eyeRay,normal);
      float glancing = 1.-clamp(dot(eyeRay,normal),0.,1.);
      float rake = mirrorRay.x+.18*mirrorRay.y;
      float windowLight = smoothstep(-.27,.05,mirrorRay.y)*(1.-smoothstep(.59,.87,mirrorRay.y));
      windowLight *= smoothstep(-.1,.38,mirrorRay.z);
      float amber = 1.-smoothstep(.041,.125,abs(rake+.52))
                   + .54*(1.-smoothstep(.012,.065,abs(rake+.73)));
      float pearl = 1.-smoothstep(.019,.12,abs(rake-.71));
      vec3 coatLight = vec3(1.,.61,.24)*amber + vec3(.55,.78,1.)*pearl;
      outgoingLight += sqrt(specular) * (
        coatLight*.82*windowLight +
        vec3(.32,.33,.41)*glancing*glancing*(.65+.35*mirrorRay.y));
      #include <opaque_fragment>`,
    );
  };
  coat.customProgramCacheKey = () => "genzo-glaze";
  return coat;
}

// Dry fibres pressed into the paper. These strokes are baked once with
// the print, never drawn in screen space or regenerated while it moves.
export function washi(c: C) {
  const { width, height } = c.canvas;
  const rand = series(1119);
  c.save();
  for (const [tint, size] of [
    ["#6e391526", 1.2],
    ["#fff7d94d", 1.6],
  ] as const) {
    c.strokeStyle = tint;
    c.lineWidth = size;
    c.beginPath();
    for (let i = 0; i < (width * height) / 590; i++) {
      const x = rand() * width,
        y = rand() * height;
      const dx = 4 + rand() * 19,
        dy = 6 * rand() - 3;
      c.moveTo(x, y);
      c.quadraticCurveTo(x + dx * 0.33, y + rand() * 5 - 2, x + dx, y + dy);
    }
    c.stroke();
  }
  c.restore();
}

// Derivative normals follow the moving pleats and the unrolling page.
// A small unlit contribution keeps the ink readable throughout the turn.
export function printedPaper(map: T.Texture) {
  return new T.MeshPhongMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    flatShading: true,
    map,
    color: 0xe7e6eb,
    emissive: 0x736c60,
    emissiveMap: map,
    specular: 0x312118,
    shininess: 11,
  });
}
export function sketch(c: C, d: string, fill: string, stroke = "", size = 1) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = size;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function dot(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fill();
}
function flecks(c: C, w: number, h: number, n: number) {
  const r = series(5473);
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 3 ? "#642b1233" : "#fff7cd80";
    c.fillRect(r() * w, r() * h, r() * 3.2 + 0.67, r() * 1.76 + 0.66);
  }
}
function birds(c: C, x: number, y: number, k: number) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(66 * i, Math.sin(i * 2.9) * 36 - 13 * i);
    c.rotate(-0.16);
    c.scale(0.83 + 0.12 * (i % 3), 0.84);
    sketch(c, "M-36 -16 Q-12 -17 0 -3 Q19 -14 36 -11 Q12 -7 0 7 Q-13 -8 -36 -16", "#242331");
    c.restore();
  }
  c.restore();
}
function haze(c: C, w: number, top: number, n: number) {
  const r = series(731);
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? "#ffd3807a" : "#fff7cc99";
    c.fillRect(r() * w - 50, top + 180 * r(), w * 0.13 + r() * w * 0.36, 2 + 11 * r());
  }
}
export function breakers(g: C, x: number, y: number, k: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s * k, k);
  const foam = "#ffefcb",
    navy = "#142940";
  const shape =
    "M-25 291 C100 259 59 56 230 27 Q339 1 382 119 C302 52 229 108 241 172 Q260 267 487 286 L492 359 H-25Z";
  sketch(g, shape, "#17466a", navy, 7);
  for (let i = 0; i < 10; i++) {
    const a = 20 + i * 15;
    sketch(
      g,
      `M${a} 313 C${135 + 12 * i} 220 ${92 + i * 9} ${79 + i * 5} ${246 + i * 3} ${52 + 5 * i}`,
      "",
      ["#87c6c7", "#0e253f", "#397e91", "#fff2c9"][i % 4],
      i % 3 === 0 ? 7 : 4,
    );
  }
  sketch(
    g,
    "M167 306 Q215 285 210 184 Q233 258 424 297 Q262 301 206 244 Q248 293 315 317Z",
    "#86bbbf",
    navy,
    4,
  );
  sketch(
    g,
    "M11 290 Q94 225 109 141 L119 157 Q128 95 167 57 L168 77 Q189 6 277 16 L257 4 Q340 0 373 58 Q388 86 401 143 Q370 98 360 142 Q346 78 310 96 Q268 66 242 138 Q231 104 207 117 Q211 79 168 107 Q130 139 87 240Z",
    foam,
    navy,
    4,
  );
  sketch(
    g,
    "M112 202 Q122 89 205 91 Q205 75 254 62 M291 47 Q352 27 375 99 M163 86 Q168 53 212 44",
    "",
    navy,
    3,
  );
  const rand = series(465);
  for (let i = 0; i < 45; i++) {
    const a = rand() * 3.46;
    const px = 258 + 149 * Math.cos(a + 0.05),
      py = 141 - 112 * Math.sin(a + 0.05);
    const r = 2 + rand() * 12;
    dot(g, px, py, r + 2, navy);
    dot(g, px, py, r, foam);
    dot(g, px + rand() * 84, py - 76 * rand(), 1 + rand() * 5, foam);
  }
  g.restore();
}
function blossom(c: C, x: number, y: number, r: number, light: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.rotate(x * 0.42);
  for (let i = 0; i < 5; i++) {
    c.rotate(turn / 5);
    sketch(
      c,
      "M0 0 C-.73 -.52 -.34 -1.38 0 -.97 C.35 -1.41 .68 -.51 0 0",
      light ? "#fff0ce" : "#d94835",
      "#862629",
      0.055,
    );
  }
  dot(c, 0, 0, 0.198, "#e99423");
  c.restore();
}
export function fanPrint() {
  return textile(960, 512, (c) => {
    const ground = c.createLinearGradient(0, 0, 0, 512);
    ground.addColorStop(0, "#ce7225");
    ground.addColorStop(0.33, "#ffcf68");
    ground.addColorStop(0.78, "#fff0bd");
    ground.addColorStop(1, "#e29a42");
    c.fillStyle = ground;
    c.fillRect(0, 0, 960, 512);
    dot(c, 564, 227, 137, "#ffe7a7");
    dot(c, 564, 227, 128, "#c32f1c");
    haze(c, 960, 181, 13);
    birds(c, 421, 195, 0.714);
    for (let i = 0; i < 7; i++) {
      const y = 368 + 19 * i;
      sketch(
        c,
        `M0 ${y} C245 ${y - 76} 420 ${y + 95} 715 ${y - 22} L1000 ${y - 110} V555 H0Z`,
        ["#447787", "#112d48", "#24708a", "#162d4d"][i % 4],
        "#ffedc8",
        3,
      );
    }
    breakers(c, 72, 151, 1.12);
    breakers(c, 970, 272, 0.79, -1);
    // Japanese apricot blossom, a dark branch catches the upper guards.
    sketch(
      c,
      "M1000 359 Q880 308 828 238 Q723 151 645 65 Q737 110 785 171 L767 110 L828 193 Q882 253 1006 272Z",
      "#39211e",
    );
    sketch(c, "M897 267 Q821 212 688 230 L623 256 Q665 213 759 207 L701 180 Q805 178 911 242Z", "#40251e");
    const r = series(16);
    for (let i = 0; i < 34; i++) {
      const x = 635 + r() * 303,
        y = (i % 2 ? (x - 640) * 0.84 + 50 : 225) + r() * 74 - 30;
      blossom(c, x, y, 9 + 22 * r(), i % 3 !== 0);
    }
    washi(c);
    flecks(c, 960, 512, 7600);
  });
}
function gate(c: C, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    sketch(c, "M69 4 L88 4 L99 212 L76 212Z", "#cb4020", "#471c19", 5);
    sketch(c, "M79 9 L86 9 L96 189 L89 189Z", "#ee7030");
    sketch(c, "M74 179 L100 179 L103 221 H75Z", "#152530");
    c.restore();
  }
  sketch(c, "M-124 0 Q0 25 124 0 L114 30 Q0 45 -114 30Z M-112 60 H112 V73 H-112Z", "#b32a14", "#501014", 5);
  sketch(c, "M-149 -16 Q0 18 149 -16 L132 5 Q0 28 -132 5Z", "#122539");
  c.fillStyle = "#142832";
  c.fillRect(-14, 28, 28, 39);
  c.strokeStyle = "#ffcb63";
  c.lineWidth = 3;
  c.strokeRect(-13, 31, 26, 34);
  c.restore();
}
export function landscape() {
  return textile(640, 896, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 896);
    wash.addColorStop(0, "#d68b48");
    wash.addColorStop(0.33, "#ffeabd");
    wash.addColorStop(0.69, "#ffe4b2");
    wash.addColorStop(1, "#ffc971");
    c.fillStyle = wash;
    c.fillRect(0, 0, 640, 896);
    dot(c, 401, 253, 142, "#cc321d");
    haze(c, 640, 151, 15);
    birds(c, 131, 212, 0.637);
    sketch(
      c,
      "M-10 509 Q189 419 279 313 L315 314 L346 306 Q477 431 655 497 V561 H-17Z",
      "#2b516e",
      "#1a3551",
      6,
    );
    sketch(
      c,
      "M12 502 Q201 409 279 313 L312 314 L343 308 Q478 431 655 497 L359 366 L400 433 L326 366 L334 389 L304 364 L282 400 L288 364 L236 411 L251 369 L168 431 L187 406Z",
      "#fff8d8",
    );
    const r = series(652);
    for (let i = 0; i < 18; i++) {
      const dx = (i - 9) * 15;
      sketch(
        c,
        `M${299 + dx * 0.53} ${367 + Math.abs(dx) * 0.31} l${dx * 0.76} ${64 + r() * 56}`,
        "",
        i % 2 ? "#668899" : "#102c45",
        1 + r() * 5,
      );
    }
    for (let i = 0; i < 3; i++) {
      const h = 453 + 65 * i;
      sketch(
        c,
        `M0 ${h} Q54 ${h - 56} 121 ${h} T335 ${h + 61} Q566 ${h + 19} 657 ${h - 97} V900 H0Z`,
        ["#597987", "#305165", "#152e42"][i],
        "#f5d894",
        4,
      );
    }
    haze(c, 640, 461, 18);
    sketch(c, "M0 674 Q240 602 640 654 V896 H0Z", "#165474");
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 2 ? "#fff0b1" : "#507a8f";
      c.fillRect(r() * 648, 653 + r() * 226, 7 + r() * 146, 2 + 4 * r());
    }
    gate(c, 260, 478, 1.063);
    sketch(
      c,
      "M638 393 Q569 432 553 523 L524 591 L543 527 Q493 462 424 490 L443 480 L358 476 L470 465 Q518 462 544 499 Q548 424 640 337Z",
      "#251e22",
    );
    for (let i = 0; i < 80; i++) {
      const x = 374 + 260 * r(),
        y = 472 - (x > 481 ? 1.26 * (x - 486) : 0) + r() * 44 - 36;
      const col = i % 3 ? "#193a3f" : "#2d4d48";
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, 12 + r() * 41, 6 + r() * 17, 0, 0, turn);
      c.fill();
      sketch(c, `M${x - 25} ${y}q19 -17 49 -6`, "", "#b78b42", 2);
    }
    sketch(c, "M36 660 Q111 655 179 734 L294 799 L472 831 L627 784 V938 H34Z", "#122636");
    gate(c, 394, 749, 0.28);
    // Lacquered signature seal and indigo silk borders with gold lozenges.
    c.fillStyle = "#b12215";
    c.fillRect(105, 278, 41, 57);
    sketch(c, "M112 308 H139 M125 288 V325 M114 290 L138 326 M138 290 L115 326", "", "#fff2bf", 4);
    for (const x of [0, 568]) {
      c.fillStyle = "#183345";
      c.fillRect(x, 0, 72, 896);
      for (const u of [8, 58, 68]) {
        c.fillStyle = "#d49635";
        c.fillRect(x + u, 0, u === 58 ? 6 : 3, 896);
      }
      for (let y = -10; y < 904; y += 47) {
        sketch(c, `M${x + 33} ${y} l21 23 -21 23 -21 -23Z`, "#273c44", "#bf8543", 3);
        blossom(c, x + 33, y + 23, 9, false);
      }
    }
    for (const y of [0, 845]) {
      c.fillStyle = "#792518";
      c.fillRect(0, y, 640, 51);
      for (let x = 0; x < 650; x += 42)
        sketch(c, `M${x} ${y + 6} l19 19 -19 20 -19 -20Z`, "#ad3d1c", "#fcbd51", 3);
    }
    washi(c);
    flecks(c, 640, 896, 17400);
  });
}
