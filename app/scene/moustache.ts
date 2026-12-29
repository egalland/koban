import * as T from "three";
import { bridge, ramp } from "../../lib/stagecraft.ts";

// The grip and strands share a point in the upper lip's local frame,
// even when the head turns during the gesture.
export function twirl() {
  const grip = new T.Vector3();
  const tug = new T.Vector4();
  const pose = { grip, tug, weight: 0, touch: 0, roll: 0, smile: 0, blink: 0, study: 0, flick: 0 };
  return Object.assign((age: number) => {
    const weight = bridge(age, 0, 0.94, 2.19, 3.13);
    const touch = bridge(age, 0.82, 1.078, 1.962, 2.086);
    const pull = ramp(age, 1.08, 1.88);
    const roll = bridge(age, 1.02, 1.51, 1.62, 1.965);
    const flick = ramp(age, 1.978, 2.34);
    const dt = Math.max(0, age - 1.99);
    const decay = Math.exp(-4.84 * dt) * (1 - ramp(dt, 0.83, 1.137));
    const spring = (Math.cos(22 * dt) + 0.22 * Math.sin(22 * dt)) * decay;
    const dy = 0.126 * roll + 0.096 * pull;
    // The fingers continue outwards instead of following the recoil.
    tug.set(0.407 * pull * spring, dy * spring + 0.112 * Math.sin(dt * 26) * decay,
      (0.157 * pull + 0.077 * roll) * spring, touch);
    grip.set(0.86 + 0.407 * pull + 0.243 * flick + 0.135 * (1 - touch),
      -0.084 + dy + 0.057 * flick, -0.124 + 0.157 * pull + 0.077 * roll + 0.173 * (1 - touch));
    pose.weight = weight;
    pose.touch = touch;
    pose.roll = roll;
    pose.flick = flick;
    pose.study = bridge(age, 0.33, 0.89, 1.61, 2.07);
    pose.smile = bridge(age, 1.59, 2.14, 2.42, 3.115);
    pose.blink = bridge(age, 1.953, 2.043, 2.088, 2.234);
    return pose;
  }, { pose });
}
export type Twirl = ReturnType<typeof twirl>["pose"];

export const twirlShader = `
 uniform vec4 tug;
 vec3 curlTip(vec3 p, vec3 free){
   float carry=smoothstep(.22,.86,p.x);
   float clampTip=tug.w*smoothstep(.64,.86,p.x);
   vec3 squeeze=vec3(0.,-.084-p.y,-.124-p.z)*clampTip*.53;
   return free*(1.-clampTip)+squeeze+tug.xyz*carry;
 }
`;
