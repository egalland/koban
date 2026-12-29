import { twirlShader, type Twirl } from "./moustache";
import { brushShader, type BeardCue } from "./grooming";
import * as T from "three";
import { clamp } from "./form";
import { spring } from "../../lib/gesture";

// A shared bend carries the mass of each joint. A second, travelling
// wave is phase-shifted along each lock and grows from zero at the root.
// No buffer writes or mesh rebuilds during the performance.
const waves = `
attribute vec3 comb;
uniform vec4 current;
vec3 filament(){
  float u=comb.x;
  float t=current.x;
  float phi=comb.y;
  float lag=u*(2.09+.41*comb.z);
  float sweep=sin(3.55*t-lag+phi*.28);
  float ripple=sin(5.41*t+phi-lag*1.731);
  float curl=sin(2.24*t+.41*phi-lag*.864);
  float amount=comb.z*u*u*current.y;
  return amount * vec3(
    .038*sweep + .022*ripple + current.z*(.6*curl-.26),
    .049*curl + .031*ripple + current.w*(sweep+.26),
    .038*curl - .029*sweep + .011*ripple);
}
`;
function flexible(
  root: T.Object3D,
  weights: (x: number, y: number, z: number) => [number, number, number],
  current?: T.Vector4,
  brush?: BeardCue,
  curl?: Twirl,
) {
  const sway = new T.Matrix3().multiplyScalar(0);
  const variants = new Map<T.Material, T.Material>();
  for (const object of root.children) {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) continue;
    const mesh = object as T.Mesh<T.BufferGeometry, T.Material>;
    const geo = mesh.geometry;
    object.updateMatrix();
    geo.applyMatrix4(object.matrix);
    object.position.setScalar(0);
    object.quaternion.identity();
    object.scale.setScalar(1);
    object.updateMatrix();
    const points = geo.getAttribute("position");
    const drivers = new Float32Array(3 * points.count);
    for (let i = 0; i < points.count; i++) {
      const [a, b, c] = weights(points.getX(i), points.getY(i), points.getZ(i));
      drivers[3 * i] = a;
      drivers[3 * i + 1] = b;
      drivers[3 * i + 2] = c;
    }
    geo.setAttribute("flex", new T.BufferAttribute(drivers, 3));
    geo.computeBoundingSphere();
    if (geo.boundingSphere) geo.boundingSphere.radius += 0.35;
    const original = mesh.material;
    let mat = variants.get(original);
    if (!mat) {
      const locks = current && geo.hasAttribute("comb");
      const header =
        "uniform mat3 sway; attribute vec3 flex;\n" + (locks ? waves : "") + (brush ? brushShader : curl ? twirlShader : "");
      const free = locks ? "sway*flex*smoothstep(.0,.43,comb.x)+filament()" : "sway*flex";
      const move = brush ? "groom(position," + free + ")" : curl ? "curlTip(position," + free + ")" : free;
      const field = {
        ...(brush ? { pinchAt: { value: brush.lock }, sweep: { value: brush.bend } } : {}),
        ...(curl ? { tug: { value: curl.tug } } : {}),
        sway: { value: sway },
        ...(locks ? { current: { value: current } } : {}),
      };
      if (original instanceof T.ShaderMaterial) {
        // Share pigment with all the ink and fabric using this print.
        mat = new T.ShaderMaterial({
          uniforms: { ...original.uniforms, ...field },
          side: original.side,
          vertexColors: original.vertexColors,
          fragmentShader: original.fragmentShader,
          vertexShader: header + original.vertexShader.replace(/\bposition\b/g, "(position+" + move + ")"),
        });
      } else {
        mat = original.clone();
        mat.onBeforeCompile = (program) => {
          Object.assign(program.uniforms, field);
          program.vertexShader =
            header +
            program.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\ntransformed+=" + move + ";",
            );
        };
        mat.customProgramCacheKey = () =>
          brush ? "genzo-beard-grip" : curl ? "genzo-twirl" : locks ? "genzo-wind-filaments" : "genzo-wind";
      }
      variants.set(original, mat);
    }
    mesh.material = mat;
  }
  return sway;
}
export function drape(
  hair: T.Group,
  nape: T.Group,
  falls: T.Group,
  beard: T.Group,
  whiskers: T.Group,
  ties: T.Group,
  arm: T.Group,
  fist: T.Group,
  brush: BeardCue,
  curl: Twirl,
) {
  const air = new T.Vector4(0, 0, 0, 0),
    neckAir = air.clone(),
    chinAir = air.clone(),
    lipAir = air.clone();
  const locks = flexible(
    hair,
    (x, y) => {
      const u = clamp((-x - 0.065) / 1.39);
      return [u * u, u * u * clamp(y + 0.59), u * u * (2 * u - 1)];
    },
    air,
  );
  const trail = flexible(
    nape,
    (x, y) => {
      const u = clamp((x * 0.61 - y * 0.73) / 0.895);
      return [u * u, u * u * clamp(y + 0.76), u * u * u];
    },
    neckAir,
  );
  const loose = flexible(
    falls,
    (x, y, z) => {
      const u = clamp((-y - 0.14) / 0.976);
      return [u * u, u * u * clamp(x, -1, 1), u * u * clamp(-z, -1, 1)];
    },
    neckAir,
  );
  const ends = flexible(
    beard,
    (x, y) => {
      const u = clamp((-y - 0.05) / 1.14);
      return [u * u, u * u * clamp((x - u * 0.18) * 2.8, -1, 1), u * u * u];
    },
    chinAir,
    brush,
  );
  const tips = flexible(
    whiskers,
    (x) => {
      const t = clamp((Math.abs(x) - 0.098) / 0.78);
      return [t * t, t * t * Math.sign(x), t * t * t];
    },
    lipAir,
    undefined,
    curl,
  );
  const braids = flexible(ties, (x, y) => {
    const u = clamp((Math.hypot(x, y) - 0.31) / 1.16);
    return [u * u, u * u * clamp(2 * y + 1, -1, 1), u * u * u];
  });
  const sleeve = (x: number, y: number): [number, number, number] => {
    const u = clamp((-0.14 - y) / 1.32);
    return [u * u, u * clamp((x + 0.4) * 1.59, -1, 1), u * u * u];
  };
  const hems = [flexible(arm, sleeve), flexible(fist, sleeve)];
  const hairLag = spring(1.47, 0.53),
    chinLag = spring(1.25, 0.62),
    beardLag = spring(2.07, 0.54),
    laceLag = spring(1.04, 0.47);
  const napeLag = spring(1.38, 0.49),
    windLag = spring(1.17, 0.54),
    heavy = spring(1.02, 0.66);
  const robe = spring(1.72, 0.59),
    sleeveLag = spring(1.5, 0.57);
  return (
    time: number,
    dt: number,
    quiet: boolean,
    head: T.Group,
    voice: number,
    wind: number,
    gesture: number,
  ) => {
    const { x, y, z } = head.rotation;
    const pull = y + 0.53 * z;
    const jaw = x + 0.166 * voice;
    const side = clamp(chinLag(pull, dt, quiet) - pull, -0.42, 0.42);
    const bend = clamp(beardLag(jaw, dt, quiet) - jaw, -0.39, 0.39);
    const lift = clamp(hairLag(x - z + 0.18 * y, dt, quiet) - (x - z + 0.18 * y), -0.35, 0.35);
    const lag = clamp(laceLag(z + 0.43 * x, dt, quiet) - z - 0.43 * x, -0.29, 0.29);
    const fold = clamp(robe(arm.position.y, dt, quiet) - arm.position.y, -0.35, 0.35);
    const hem = clamp(sleeveLag(gesture, dt, quiet) - gesture, -0.48, 0.48);
    const lagged = napeLag(y - 0.48 * x - 0.44 * z, dt, quiet) - (y - 0.48 * x - 0.44 * z);
    const airFlow = windLag(wind, dt, quiet);
    const beardWind = heavy(wind, dt, quiet);
    if (quiet) {
      for (const field of [air, neckAir, chinAir, lipAir]) field.set(0, 0, 0, 0);
      for (const field of [locks, trail, loose, ends, tips, braids, ...hems]) field.multiplyScalar(0);
      return;
    }
    const ripple = Math.sin(time * 4.876 + 0.91) + 0.54 * Math.sin(time * 6.719);
    air.set(time, 0.97 + 0.39 * Math.abs(wind), 0.06 * side, 0.051 * lift + 0.022 * wind);
    neckAir.set(time + 0.13, 0.91 + 0.27 * Math.abs(airFlow), -0.1 * lagged, 0.049 * lift);
    chinAir.set(
      time - 0.09,
      0.896 + 0.34 * Math.abs(beardWind),
      0.041 + 0.15 * side,
      0.08 * bend + 0.016 * voice,
    );
    lipAir.set(time, 0.43 + 0.17 * Math.abs(voice), 0.032 + 0.04 * side, 0.02 + 0.043 * voice);
    const breath = Math.sin(time * 2.35);
    trail.set(
      0.139 * airFlow - 0.33 * lagged,
      -0.04 * ripple,
      0.051 * breath,
      0.125 * wind + 0.265 * lift,
      0.046 * breath,
      0.062 * ripple,
      0.189 * lagged - 0.08 * airFlow,
      0.052 * ripple,
      0.031 * breath,
    );
    loose.set(
      0.074 * airFlow - 0.252 * lagged,
      0.051 * breath,
      0.092 * wind,
      0.041 * wind + 0.196 * lift,
      0.063 * breath,
      0.026 * ripple,
      0.229 * lagged - 0.043 * airFlow,
      0.054 * ripple,
      0.098 * bend,
    );
    locks.set(
      -0.058 * wind,
      0.029 * ripple,
      0,
      0.169 * airFlow + 0.56 * lift,
      0.063 * ripple,
      0.073 * breath,
      0.12 * side,
      -0.036 * ripple,
      0.042 * wind,
    );
    ends.set(
      0.545 * side + 0.128 * beardWind,
      0.024 * ripple,
      0.059 * breath,
      0.109 * bend,
      0.043 * beardWind + 0.03 * ripple,
      0.016 * breath,
      -0.51 * bend,
      0.104 * side,
      0.052 * wind,
    );
    tips.set(
      0.038 * side,
      0.022 * wind,
      0.014 * ripple,
      0.089 * bend + 0.04 * voice,
      0.039 * wind,
      0.019 * ripple,
      -0.11 * bend,
      0.025 * ripple,
      0.023 * wind,
    );
    braids.set(
      0.035 * wind - 0.21 * lag,
      0.051 * ripple,
      0.013 * breath,
      0.57 * lag + 0.061 * wind,
      -0.047 * breath,
      0.043 * ripple,
      -0.23 * side,
      0.032 * wind,
      0.029 * ripple,
    );
    hems[0].set(
      -0.29 * fold + 0.034 * wind,
      0.014 * ripple,
      -0.025 * breath,
      0.45 * fold,
      0.023 * wind,
      0.032 * breath,
      -0.18 * fold,
      0.028 * wind,
      0.017 * ripple,
    );
    hems[1].set(
      -0.27 * hem,
      0.032 * wind,
      0.03 * breath,
      -0.34 * hem,
      0.028 * wind,
      0.022 * ripple,
      0.28 * hem,
      0.017 * breath,
      0.017 * ripple,
    );
  };
}
