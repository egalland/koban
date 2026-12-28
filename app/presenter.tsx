"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import type { useVoice } from "@/lib/client";
import { gestures, sampledGesture } from "@/lib/gesture";
import type { Direction } from "./scene/theatre";
type Voice = ReturnType<typeof useVoice>;
export function Presenter({
  voice,
  phase,
  mood = 0,
  center = false,
  piles,
  verdict,
  portrait = false,
}: {
  voice: Voice;
  phase: string;
  mood?: number;
  center?: boolean;
  piles?: readonly number[];
  verdict?: number;
  portrait?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    anchor = useRef<HTMLDivElement>(null);
  const tossId = useRef(0);
  const cel = useRef<HTMLSpanElement>(null);
  const [mode, set] = useState<"wait" | "3d" | "flat">("wait");
  const state = useRef<Direction>({
    pose: voice.pose,
    direction: voice.direction,
    talking: voice.talking,
    mood,
    phase,
    piles,
    verdict,
  });
  useLayoutEffect(() => {
    state.current = {
      pose: voice.pose,
      direction: voice.direction,
      talking: voice.talking,
      mood,
      phase,
      piles,
      verdict,
    };
  }, [voice.pose, voice.direction, voice.talking, mood, phase, piles, verdict]);
  useEffect(() => {
    let dispose: (() => void) | undefined,
      closed = false;
    const fallback = () => {
      if (!closed) set("flat");
    };
    import("./scene/theatre")
      .then(({ theatre }) => {
        if (closed || !ref.current || !anchor.current) return;
        dispose = theatre(
          ref.current,
          anchor.current,
          () => ({ ...state.current, tossId: tossId.current }),
          fallback,
          portrait,
        );
        set("3d");
      })
      .catch(fallback);
    return () => {
      closed = true;
      dispose?.();
    };
  }, [portrait]);
  useEffect(() => {
    if (mode !== "flat" || !cel.current) return;
    const el = cel.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let last = -1;
    const perform = gestures();
    const base = new Image(),
      extra = new Image();
    base.onload = () => {
      el.dataset.ready = "true";
    };
    extra.onload = () => {
      el.dataset.gestures = "true";
    };
    base.src = "/genzo-poses.webp?v=4";
    const loadExtra = () => {
      if (!reduced.matches && !extra.src) extra.src = "/genzo-gestes.webp?v=5";
    };
    loadExtra();
    reduced.addEventListener("change", loadExtra);
    const render = () => {
      if (document.hidden) return;
      const direction = state.current;
      const rest = !direction.talking && !reduced.matches;
      const blink = rest && (performance.now() - start) % 3370 > 3255;
      const speakingPose = direction.pose(),
        cue = reduced.matches ? undefined : direction.direction?.();
      let pose = blink ? 9 : speakingPose;
      if (cue) {
        const { act, energy, progress } = cue;
        if (act === "laugh") pose = energy > 0.69 ? 12 : energy > 0.38 ? 11 : 10;
        if (act === "cough" && progress > 0.04 && progress < 0.955)
          pose = progress < 0.14 || progress > 0.89 ? 13 : 14;
        if (act === "challenge" && progress > 0.764 && progress < 0.873) pose = 15;
        if (act === "coin" && progress > 0.22 && progress < 0.81) pose = energy > 0.39 ? 16 : 17;
        if (act === "rally" && energy > 0.66) pose = 18;
        if (act === "sigh" && energy > 0.49) pose = 19;
      }
      const quiet = reduced.matches || !el.dataset.gestures;
      const movement = perform((performance.now() - start) / 1000, {
        ...direction,
        quiet,
        acting: cue,
        tossId: tossId.current,
      });
      const index = quiet ? undefined : sampledGesture(movement, speakingPose, direction.talking);
      const frame = index ?? pose;
      const key = index === undefined ? pose : index + 20;
      if (last === key) return;
      last = key;
      el.classList.toggle("gesture", index !== undefined);
      const rows = index === undefined ? 4 : 7;
      el.style.backgroundPosition =
        (frame % 5) * 25 + "% " + (Math.floor(frame / 5) * 100) / (rows - 1) + "%";
    };
    render();
    const id = setInterval(render, 42);
    return () => {
      clearInterval(id);
      reduced.removeEventListener("change", loadExtra);
      base.onload = extra.onload = null;
    };
  }, [mode]);
  return (
    <>
      <div
        className={"theatre " + mode + (center ? " center" : "")}
        role="img"
        aria-label="Maître Genzō sur la scène du dojo"
      >
        <div ref={anchor} className="actorSpace">
          <span aria-hidden="true" ref={cel} className="cel" />
        </div>
        <canvas ref={ref} aria-hidden="true" />
      </div>
      {mode !== "wait" && (phase === "welcome" || phase === "lobby") && (
        <button
          type="button"
          className="flipKoban"
          aria-label="Faire lancer son kōban à Genzō"
          title="Faire lancer son kōban à Genzō"
          onClick={() => {
            tossId.current++;
          }}
        />
      )}
    </>
  );
}
