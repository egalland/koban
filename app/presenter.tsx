"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import type { useVoice } from "@/lib/client";
import type { Direction } from "./scene/theatre";
type Voice = ReturnType<typeof useVoice>;
export function Presenter({
  voice,
  phase,
  mood = 0,
  center = false,
}: {
  voice: Voice;
  phase: string;
  mood?: number;
  center?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    anchor = useRef<HTMLDivElement>(null);
  const [mode, set] = useState<"wait" | "3d" | "flat">("wait");
  const state = useRef<Direction>({ pose: voice.pose, talking: voice.talking, mood, phase });
  useLayoutEffect(() => {
    state.current = { pose: voice.pose, talking: voice.talking, mood, phase };
  }, [voice.pose, voice.talking, mood, phase]);
  useEffect(() => {
    let dispose: (() => void) | undefined,
      closed = false;
    const fallback = () => {
      if (!closed) set("flat");
    };
    import("./scene/theatre")
      .then(({ theatre }) => {
        if (closed || !ref.current || !anchor.current) return;
        dispose = theatre(ref.current, anchor.current, () => state.current, fallback);
        set("3d");
      })
      .catch(fallback);
    return () => {
      closed = true;
      dispose?.();
    };
  }, []);
  useEffect(() => {
    if (mode !== "flat" || !anchor.current) return;
    const el = anchor.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let last = -1;
    const render = () => {
      if (document.hidden) return;
      const direction = state.current;
      const rest = !direction.talking && !reduced.matches;
      const blink = rest && (performance.now() - start) % 3370 > 3255;
      const pose = blink ? 9 : direction.pose();
      if (last === pose) return;
      last = pose;
      el.style.backgroundPosition = (pose % 5) * 25 + "% " + (pose < 5 ? 0 : 100) + "%";
    };
    render();
    const id = setInterval(render, 42);
    return () => clearInterval(id);
  }, [mode]);
  return (
    <div
      className={"theatre " + mode + (center ? " center" : "")}
      role="img"
      aria-label="Maître Genzō sur la scène du dojo"
    >
      <div ref={anchor} className="actorSpace" />
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}
