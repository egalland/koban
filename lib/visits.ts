import { duration } from "./interlude.ts";
import { scenario, type Trick } from "./showcase.ts";
import { finishStep, span, material } from "./stagecraft.ts";

// Keep at most one waiting request. An early change cancels a reach, a
// later one completes the lift and the return before starting another.
export function visits() {
  let take = 0,
    name: Trick = "coin",
    pose = scenario(name, take);
  let age = duration,
    hasCoin = true,
    transfer = 0,
    collect = false,
    unwinding = false;
  const halfTrip = 1.052;
  return (next: Trick, requested: number, dt: number) => {
    let started = false;
    const pending = requested !== take;
    const last = span(pose.exhibit);
    if (transfer > 0) {
      transfer += dt * (pending ? 1.38 : 1);
      if (transfer >= halfTrip) hasCoin = collect;
      if (transfer >= 2 * halfTrip) transfer = 0;
    } else if (pose.exhibit && age < last) {
      if (pending || unwinding) {
        unwinding = true;
        age = finishStep(age, dt, pose.exhibit);
      } else age += dt;
      // Keep the incoming camera path until even the butterfly has
      // landed. The coin has been on its mount since the approach.
      if (age >= (material(pose.exhibit) ? 3.503 : 3.184) && age < last) hasCoin = false;
    } else age += dt;
    // Do not pluck the kōban out of the air when a new cue is requested.
    if (pending && !transfer && (!pose.exhibit || age >= last) && (name !== "coin" || age >= 1.55)) {
      const following = scenario(next, requested);
      if (!following.exhibit && hasCoin !== (next === "coin")) {
        collect = next === "coin";
        transfer = 0.001;
      } else {
        take = requested;
        name = next;
        pose = following;
        age = 0;
        started = true;
        unwinding = false;
      }
    }
    const returning = transfer > 0 ? Math.min(transfer, halfTrip * 2 - transfer) : undefined;
    return { name, take, started, age, transfer: returning, hasCoin, pose, waiting: take !== requested };
  };
}
