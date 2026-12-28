import * as T from "three";
import { clamp } from "./form";
export type XY = [number, number];
// A deterministic seed keeps the fine pen marks stable across cameras and poses.
export function series(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function radius(keys: number[], t: number) {
  const a = clamp(t) * (keys.length - 1),
    k = Math.min(keys.length - 2, Math.floor(a)),
    l = a - k;
  const low = keys[k],
    high = keys[k + 1],
    m = (high - (keys[k - 1] ?? low)) * 0.5,
    n = ((keys[k + 2] ?? high) - low) * 0.5;
  return low + l * (m + l * (3 * (high - low) - 2 * m - n + l * (2 * (low - high) + m + n)));
}
// Ink is applied in the model's UV space. A nib is defined by a trajectory,
// a width envelope, and a pigment. The resulting material wraps the sculpture.
export class Brush {
  private node: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  readonly half: number;
  readonly rand = series(871206);
  constructor(width: number, extent: number, fill: string) {
    this.node = document.createElement("canvas");
    this.node.width = this.node.height = width;
    this.ctx = this.node.getContext("2d", { alpha: false, willReadFrequently: true })!;
    this.ctx.fillStyle = fill;
    this.ctx.fillRect(0, 0, width, width);
    this.half = extent / 2;
    this.ctx.setTransform(width / extent, 0, 0, -width / extent, width * 0.5, width * 0.5);
  }
  wash(color: string, x: number, y: number, w: number, h: number, angle = 0) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w, h);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  dot(ink: string, x: number, y: number, w: number, h = w, a = 0) {
    const c = this.ctx;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    c.fill();
  }
  pen(ink: string, path: XY[], width: number | number[], rag = 0.05) {
    const xs = path.map((p) => p[0]),
      ys = path.map((p) => p[1]),
      size = typeof width === "number" ? [0, width, width * 0.74, 0] : width;
    const n = Math.max(9, 5 * path.length),
      ctx = this.ctx;
    const far: XY[] = [];
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = radius(xs, t),
        y = radius(ys, t);
      const dx = radius(xs, t + 0.001) - radius(xs, t - 0.001),
        dy = radius(ys, t + 0.001) - radius(ys, t - 0.001);
      const scale = (Math.max(0.000012, radius(size, t)) * 0.5) / (Math.hypot(dx, dy) || 1);
      const l = scale * (1 + rag * (2 * this.rand() - 1)),
        r = scale * (1 + rag * (2 * this.rand() - 1));
      if (!i) ctx.moveTo(x - dy * l, y + dx * l);
      else ctx.lineTo(x - dy * l, y + dx * l);
      far.push([x + dy * r, y - dx * r]);
    }
    for (let i = n; i >= 0; i--) ctx.lineTo(...far[i]);
    ctx.closePath();
    ctx.fill();
  }
  sheet() {
    const map = new T.CanvasTexture(this.node);
    map.anisotropy = 2;
    return map;
  }
}
export const vertex = `
 varying vec2 st;
 varying vec3 normalView;
 void main(){
    st=uv;
    normalView=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 }`;
export const paper = `
 float grain(){
   vec3 p=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z)-.5;
 }
`;
const grazing = `
 // Grazing light over the printed skin, hair and silk. The angle follows
 // the host's moving position relative to the paper lantern. Independent
 // previews that do not bind the stage light use the neutral zero vector.
 uniform vec4 bounce;
 vec3 sidelight(vec3 c,vec3 n){
    float facing=clamp(abs(n.z),0.,1.);
    float edge=smoothstep(.03,.24,facing)*(1.-smoothstep(.41,.886,facing));
    float warm=smoothstep(.18,.93,dot(n,vec3(-.973,bounce.w,.037)));
    float cool=smoothstep(.16,1.,dot(n,vec3(.923,.364,-.076)));
    float paper=max(.0,dot(c,vec3(.297,.571,.132)));
    vec3 fill=vec3(1.,.51,.128)*warm*bounce.x+vec3(.239,.558,1.)*cool*bounce.y;
    vec3 lit=c*(1.-bounce.z*(1.-.77*warm)*vec3(.904,.631,.303));
    return lit+fill*edge*(.23+1.23*paper)*(1.-.57*c);
 }
`;
// Pigments are already mixed in perceptual colour space, as on a printed page.
export function print(map: T.Texture, fragmentShader: string, vertexShader = vertex) {
  const mat = new T.ShaderMaterial({
    uniforms: { pigment: { value: map }, bounce: { value: new T.Vector4(0, 0, 0, 0) } },
    vertexShader,
    fragmentShader:
      "uniform sampler2D pigment; varying vec2 st; varying vec3 normalView;\n" +
      paper +
      grazing +
      fragmentShader,
  });
  return mat;
}
