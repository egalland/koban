"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { read, save, type useVoice } from "@/lib/client";
import { span } from "@/lib/stagecraft";
import { sampledCurtain } from "@/lib/acting";
import { stills } from "@/lib/presence";
import { gestures, sampledGesture, sampledReading } from "@/lib/gesture";
import { PersonStanding, UserRound, Sparkles, RotateCcw } from "lucide-react";
import { accessory, programme, props, type Episode } from "@/lib/interlude";
import { shelf } from "@/lib/showcase";
import type { Direction } from "./scene/theatre";
type Voice = ReturnType<typeof useVoice>;
export function Presenter({
  voice,
  phase,
  mood = 0,
  center = false,
  piles,
  carrying,
  verdict,
  portrait = false,
  episode,
}: {
  voice: Voice;
  phase: string;
  mood?: number;
  center?: boolean;
  piles?: readonly number[];
  carrying?: Direction["carrying"];
  verdict?: number;
  portrait?: boolean;
  episode?: Episode;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    anchor = useRef<HTMLDivElement>(null);
  const tossId = useRef(0),
    sketchId = useRef(0),
    repeatId = useRef(0);
  const [nextTrick, setNextTrick] = useState(false);
  const [whole, frame] = useState(() => read("camera") === "full");
  const preview = center && phase === "welcome";
  const label = nextTrick ? "Demander une surprise à Genzō" : "Faire lancer son kōban à Genzō";
  const sketch = episode && programme(episode);
  const optional = phase === "bet" || (phase === "think" && !sketch);
  const trick = optional && episode?.question ? (sketch?.prop ?? accessory(episode)) : undefined;
  const item = shelf.findIndex(([key]) => key === trick);
  const propLabel =
    (sketch ? "Revoir le geste de Genzō" : "Demander un geste à Genzō") +
    " · " +
    (shelf[item]?.[1] ?? "Barbe");
  const cel = useRef<HTMLSpanElement>(null);
  const [mode, set] = useState<"wait" | "3d" | "flat">("wait");
  const state = useRef<Direction>({
    taunt: voice.taunt,
    curtain: voice.curtain,
    noCoin: !voice.lobby,
    full: false,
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
      full: whole && !portrait && !preview,
      taunt: voice.taunt,
      curtain: voice.curtain,
      noCoin: !voice.lobby,
      pose: voice.pose,
      direction: voice.direction,
      talking: voice.talking,
      rehearsal: preview && voice.rehearsal,
      onSurprise: voice.onSurprise,
      mood,
      phase,
      carrying,
      piles,
      verdict,
      episode,
    };
  }, [
    whole,
    portrait,
    carrying,
    voice.taunt,
    voice.curtain,
    voice.lobby,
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
          () => ({
            ...state.current,
            tossId: tossId.current,
            sketchId: sketchId.current,
            repeatId: repeatId.current,
          }),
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
    let last = -1,
      began = 0,
      previous = "";
    const perform = gestures();
    const sample = stills();
    const detail = new Image();
    const base = new Image(),
      extra = new Image(),
      approach = new Image(),
      leave = new Image(),
      life = new Image(),
      finale = new Image();
    finale.onload = () => {
      el.dataset.finale = "true";
    };
    base.onload = () => {
      el.dataset.ready = "true";
    };
    approach.onload = () => {
      el.dataset.walk = "true";
    };
    leave.onload = () => {
      el.dataset.returning = "true";
    };
    extra.onload = () => {
      el.dataset.gestures = "true";
    };
    life.onload = () => {
      el.dataset.life = "true";
    };
    base.src = "/genzo-poses.webp?v=11";
    const loadExtra = () => {
      if (!reduced.matches && !finale.src) finale.src = "/genzo-verdict.webp?v=11";
      if (!reduced.matches && !extra.src) extra.src = "/genzo-gestes.webp?v=11";
      if (!reduced.matches && !approach.src) approach.src = "/genzo-approche.webp?v=11";
      if (!reduced.matches && !leave.src) leave.src = "/genzo-retour.webp?v=11";
      if (!reduced.matches && !life.src) life.src = "/genzo-vivant.webp?v=11";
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
      const quiet = reduced.matches;
      const seconds = (performance.now() - start) / 1000;
      const movement = perform(seconds, {
        ...direction,
        quiet,
        acting: cue,
        tossId: tossId.current,
        sketchId: sketchId.current,
        repeatId: repeatId.current,
      });
      if (previous !== direction.phase) {
        previous = direction.phase;
        began = seconds;
      }
      const coin = !direction.noCoin && (direction.phase === "welcome" || direction.phase === "lobby");
      const prop = movement.prop ?? (movement.waiting ? "pending" : "");
      if (el.dataset.prop !== prop) el.dataset.prop = prop;
      // Only fetch the sheet used in this round. Keep the existing poses
      // visible until it has loaded, including on a slow connection.
      if (movement.reading !== undefined && movement.prop && detail.dataset.tool !== movement.prop) {
        detail.dataset.tool = movement.prop;
        detail.src = "/lecture/" + movement.prop + ".webp?v=12";
      }
      const close =
        detail.complete && detail.naturalWidth && movement.prop === detail.dataset.tool
          ? sampledReading(movement, quiet ? 0 : speakingPose, !quiet && direction.talking)
          : undefined;
      const action =
        quiet || !el.dataset.gestures || close !== undefined
          ? undefined
          : sampledGesture(movement, speakingPose, direction.talking);
      // The first 32 frames are tosses and hand-offs, all reserved for the lobby.
      const returning = movement.prop && movement.age > span(movement.prop) * 0.5;
      const walk =
        (returning ? el.dataset.returning : el.dataset.walk) &&
        action !== undefined &&
        action >= 22 &&
        action < 32 &&
        movement.prop
          ? (coin ? 0 : 120) + (action - 22) * 12 + props.indexOf(movement.prop)
          : undefined;
      const index = walk ?? (!coin && action !== undefined && action < 32 ? undefined : action);
      const verdict =
        !quiet && el.dataset.finale && direction.curtain
          ? sampledCurtain(direction.curtain, seconds - began, speakingPose)
          : undefined;
      const breath =
        !quiet && el.dataset.life && close === undefined && index === undefined && verdict === undefined
          ? sample(seconds, direction.taunt, direction.talking, speakingPose)
          : undefined;
      const breathing = coin && breath !== undefined && breath < 36 ? breath + 120 : breath;
      const frame = verdict ?? close ?? index ?? breathing ?? pose + (coin ? 0 : 20);
      const key =
        frame +
        (verdict !== undefined
          ? 500
          : close !== undefined && movement.prop
            ? 1500 + props.indexOf(movement.prop) * 24
            : walk !== undefined
              ? returning
                ? 1100
                : 800
              : index !== undefined
                ? 50
                : breathing !== undefined
                  ? 300
                  : 0);
      if (last === key) return;
      last = key;
      el.classList.toggle("reading", close !== undefined);
      el.style.backgroundImage = close !== undefined ? "url(" + detail.src + ")" : "";
      el.classList.toggle("gesture", index !== undefined && walk === undefined);
      el.classList.toggle("approach", walk !== undefined);
      el.classList.toggle("returning", walk !== undefined && returning);
      el.classList.toggle("alive", breathing !== undefined);
      el.classList.toggle("finale", verdict !== undefined);
      const baseFrame =
        close === undefined && verdict === undefined && index === undefined && breathing === undefined;
      const rows =
        close !== undefined
          ? 4
          : walk !== undefined
            ? 20
            : index !== undefined
              ? 17
              : breathing !== undefined
                ? 13
                : verdict !== undefined
                  ? 16
                  : 8;
      const columns = close !== undefined ? 6 : baseFrame ? 5 : 12;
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
      base.onload = approach.onload = leave.onload = extra.onload = life.onload = finale.onload = null;
    };
  }, [mode]);
  return (
    <>
      <div
        data-playing={!voice.lobby || undefined}
        className={"theatre " + mode + (center ? " center" : "")}
        role="img"
        aria-label="Maître Genzō sur la scène du dojo"
      >
        <div ref={anchor} className="actorSpace">
          <span aria-hidden="true" ref={cel} className="cel" />
        </div>
        <canvas ref={ref} aria-hidden="true" />
      </div>
      {mode !== "wait" && voice.lobby && (phase === "welcome" || phase === "lobby") && (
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
      {mode === "3d" && !preview && !portrait && (
        <button
          type="button"
          className="actorZoom"
          aria-label={whole ? "Voir Genzō en portrait" : "Voir Genzō en pied"}
          title={whole ? "Portrait" : "En pied"}
          onClick={() => {
            save("camera", whole ? "bust" : "full");
            frame(!whole);
          }}
        >
          {whole ? <UserRound size={17} /> : <PersonStanding size={19} />}
        </button>
      )}
      {mode !== "wait" && trick && (
        <button
          type="button"
          className="actorProp"
          title={propLabel}
          aria-label={propLabel}
          onClick={() => {
            repeatId.current++;
          }}
        >
          {sketch ? <RotateCcw size={17} aria-hidden="true" /> : <Sparkles size={17} aria-hidden="true" />}
          {item >= 0 && (
            <i
              aria-hidden="true"
              style={{ backgroundPosition: ((item % 4) * 100) / 3 + "% " + Math.floor(item / 4) * 50 + "%" }}
            />
          )}
          <span>{sketch ? "Revoir" : "Un geste"}</span>
        </button>
      )}
      {mode !== "wait" && voice.lobby && preview && (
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
