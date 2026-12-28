"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import type { useVoice } from "@/lib/client";
import { stills } from "@/lib/presence";
import { gestures, sampledGesture } from "@/lib/gesture";
import { Sparkles } from "lucide-react";
import type { Episode } from "@/lib/interlude";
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
  episode,
}: {
  voice: Voice;
  phase: string;
  mood?: number;
  center?: boolean;
  piles?: readonly number[];
  verdict?: number;
  portrait?: boolean;
  episode?: Episode;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    anchor = useRef<HTMLDivElement>(null);
  const tossId = useRef(0),
    sketchId = useRef(0);
  const [nextTrick, setNextTrick] = useState(false);
  const preview = center && phase === "welcome";
  const label = nextTrick ? "Demander une surprise à Genzō" : "Faire lancer son kōban à Genzō";
  const cel = useRef<HTMLSpanElement>(null);
  const [mode, set] = useState<"wait" | "3d" | "flat">("wait");
  const state = useRef<Direction>({
    taunt: voice.taunt,
    pose: voice.pose,
    direction: voice.direction,
    talking: voice.talking,
    rehearsal: preview && voice.rehearsal,
    onSurprise: voice.onSurprise,
    mood,
    phase,
    piles,
    verdict,
    episode,
  });
  useLayoutEffect(() => {
    state.current = {
      taunt: voice.taunt,
      pose: voice.pose,
      direction: voice.direction,
      talking: voice.talking,
      rehearsal: preview && voice.rehearsal,
      onSurprise: voice.onSurprise,
      mood,
      phase,
      piles,
      verdict,
      episode,
    };
  }, [
    voice.taunt,
    voice.pose,
    voice.direction,
    voice.talking,
    voice.rehearsal,
    voice.onSurprise,
    preview,
    mood,
    phase,
    piles,
    verdict,
    episode,
  ]);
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
          () => ({ ...state.current, tossId: tossId.current, sketchId: sketchId.current }),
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
    const sample = stills();
    const base = new Image(),
      extra = new Image(),
      life = new Image();
    base.onload = () => {
      el.dataset.ready = "true";
    };
    extra.onload = () => {
      el.dataset.gestures = "true";
    };
    life.onload = () => {
      el.dataset.life = "true";
    };
    base.src = "/genzo-poses.webp?v=8";
    const loadExtra = () => {
      if (!reduced.matches && !extra.src) extra.src = "/genzo-gestes.webp?v=8";
      if (!reduced.matches && !life.src) life.src = "/genzo-vivant.webp?v=8";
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
      const seconds = (performance.now() - start) / 1000;
      const movement = perform(seconds, {
        ...direction,
        quiet,
        acting: cue,
        tossId: tossId.current,
        sketchId: sketchId.current,
      });
      const index = quiet ? undefined : sampledGesture(movement, speakingPose, direction.talking);
      const breathing =
        !quiet && el.dataset.life && index === undefined
          ? sample(seconds, direction.taunt, direction.talking, speakingPose)
          : undefined;
      const frame = index ?? breathing ?? pose;
      const key = index !== undefined ? index + 20 : breathing !== undefined ? breathing + 164 : pose;
      if (last === key) return;
      last = key;
      el.classList.toggle("gesture", index !== undefined);
      el.classList.toggle("alive", breathing !== undefined);
      const rows = index !== undefined ? 12 : breathing !== undefined ? 10 : 4;
      const columns = rows === 4 ? 5 : 12;
      el.style.backgroundPosition =
        ((frame % columns) * 100) / (columns - 1) +
        "% " +
        (Math.floor(frame / columns) * 100) / (rows - 1) +
        "%";
    };
    render();
    const id = setInterval(render, 42);
    return () => {
      clearInterval(id);
      reduced.removeEventListener("change", loadExtra);
      base.onload = extra.onload = life.onload = null;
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
          aria-label={label}
          title={label}
          onClick={() => {
            if (nextTrick) sketchId.current++;
            else tossId.current++;
            if (!preview) setNextTrick(!nextTrick);
          }}
        />
      )}
      {mode !== "wait" && preview && (
        <button
          type="button"
          className="genzoTrick"
          title="Demander un tour à Genzō"
          onClick={() => {
            sketchId.current++;
          }}
        >
          <Sparkles aria-hidden="true" size={16} /> Une surprise
        </button>
      )}
    </>
  );
}
