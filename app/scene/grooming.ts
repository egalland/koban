import * as T from "three";
import { bridge, ramp } from "../../lib/stagecraft.ts";

// One timeline in chin space, sampled by both the hand solver and the
// hair shader. The head may nod, breathe or look at another player.
export function grooming() {
  const lock = new T.Vector4(),
    bend = new T.Vector4(),
    tip = new T.Vector3(),
    gap = new T.Vector3();
  const pose = { lock, bend, tip, gap, touch: 0, flick: 0, weight: 0, stroke: 0, spark: 0 };
  return Object.assign(
    (age: number) => {
      const close = bridge(age, 2.38, 2.767, 4.52, 4.769);
      const u = ramp(age, 2.692, 4.308);
      const fling = ramp(age, 3.911, 4.54);
      const follow = ramp(age, 4.511, 5.044);
      const held = bridge(age, 1.321, 2.462, 5.024, 6.176);
      const t = Math.max(0, age - 4.533);
      const rebound =
        Math.exp(-2.817 * t) *
        (Math.cos(t * 10.763) + 0.26172 * Math.sin(t * 10.763)) *
        (1 - ramp(t, 1.047, 1.786));
      const a = (0.398 * u + 1.013 * fling) * rebound;
      const zPull = (0.223 * u - 0.144 * fling) * rebound;
      // A broad lock under the jaw narrows as it passes between the pads.
      lock.set(-0.188 - 0.469 * u, -0.443 - 0.757 * u, 0.214 + 0.195 * u, close);
      bend.set(a, zPull, t, held);
      const c = Math.cos(a),
        s = Math.sin(a);
      tip.set(lock.x * c - lock.y * s, lock.x * s + lock.y * c, lock.z + zPull);
      // Continue the arm on a tangent after release. The hairs rebound on
      // their own time, while the fingers fan and greet the audience.
      const host = 0.398 * u + 1.013 * fling;
      const cs = Math.cos(host),
        sn = Math.sin(host);
      gap.set(lock.x * cs - lock.y * sn, lock.x * sn + lock.y * cs, lock.z + 0.223 * u - 0.144 * fling);
      gap.x += 0.591 * follow + 0.144 * (1 - close) * (1 - fling);
      gap.y += 0.729 * follow - 0.038 * (1 - close);
      gap.z += 0.568 * follow + 0.267 * (1 - close) * (1 - fling);
      pose.touch = close;
      pose.weight = held;
      pose.flick = follow;
      pose.stroke = u;
      pose.spark = fling * (1 - ramp(age, 5.106, 5.932));
      return pose;
    },
    { pose },
  );
}
export type BeardCue = ReturnType<typeof grooming>["pose"];
export const brushShader = `
 uniform vec4 pinchAt;
 uniform vec4 sweep;
 vec3 groom(vec3 p,vec3 free){
    if(sweep.w<.001&&abs(sweep.x)<.001)return free;
    float depth=max(.01,-pinchAt.y);
    float v=max(0.,-p.y);
    float w=smoothstep(.03,depth,v);
    float root=smoothstep(.06,.378,v);
    float along=(p.y-pinchAt.y);
    float grip=pinchAt.w*root*exp(-along*along*14.);
    vec3 carried=p+free*(1.-grip);
    carried.xz=mix(carried.xz,pinchAt.xz,.808*grip);
    // The tips follow a fraction late. Preserve length by rotating the
    // fibre around its root rather than translating a flat silhouette.
    float delay=sin(min(2.42,sweep.z*9.63))*smoothstep(.7,1.43,v)*sweep.x*.19;
    float a=sweep.x*w-delay;
    float c=cos(a),s=sin(a);
    carried.xy=mat2(c,s,-s,c)*carried.xy;
    carried.z+=w*sweep.y+.047*delay;
    return carried-p;
 }
`;
