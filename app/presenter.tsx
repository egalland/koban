"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import type { useVoice } from "@/lib/client";
import { span } from "@/lib/stagecraft";
import { sampledCurtain } from "@/lib/acting";
import { stills } from "@/lib/presence";
import { gestures, sampledGesture, sampledReading } from "@/lib/gesture";
import { props, type Episode } from "@/lib/interlude";
import { lettering } from "./scene/lettering";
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
  celebration = false,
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
  celebration?: boolean;
  episode?: Episode;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    anchor = useRef<HTMLDivElement>(null);
  const preview = center && phase === "welcome";
  // The settings portrait is a second view. Only the live host makes noise.
  const onSound = preview ? undefined : voice.onSound;
  const onRemark = preview ? undefined : voice.onRemark;
  const cel = useRef<HTMLSpanElement>(null);
  const [mode, set] = useState<"wait" | "3d" | "flat">("wait");
  const state = useRef<Direction>({
    onSound,
    onRemark,
    celebration,
    taunt: voice.taunt,
    curtain: voice.curtain,
    noCoin: !voice.lobby,
    pose: voice.pose,
    direction: voice.direction,
    talking: voice.talking,
    rehearsal: preview && voice.rehearsal,
    mood,
    phase,
    piles,
    verdict,
    episode,
  });
  useLayoutEffect(() => {
    state.current = {
      onSound,
      onRemark,
      celebration,
      taunt: voice.taunt,
      curtain: voice.curtain,
      noCoin: !voice.lobby,
      pose: voice.pose,
      direction: voice.direction,
      talking: voice.talking,
      rehearsal: preview && voice.rehearsal,
      mood,
      phase,
      carrying,
      piles,
      verdict,
      episode,
    };
  }, [
    portrait,
    carrying,
    onSound,
    onRemark,
    celebration,
    voice.taunt,
    voice.curtain,
    voice.lobby,
    voice.pose,
    voice.direction,
    voice.talking,
    voice.rehearsal,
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
        dispose = theatre(ref.current, anchor.current, () => state.current, fallback, portrait);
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
    const page = lettering(el);
    let lastPage: string | undefined;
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
      curl = new Image(),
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
    base.src = "./genzo-poses.webp?v=20";
    const loadExtra = () => {
      if (!reduced.matches && !finale.src) finale.src = "./genzo-verdict.webp?v=20";
      if (!reduced.matches && !extra.src) extra.src = "./genzo-gestes.webp?v=20";
      if (!reduced.matches && !approach.src) approach.src = "./genzo-approche.webp?v=20";
      if (!reduced.matches && !leave.src) leave.src = "./genzo-retour.webp?v=20";
      if (!reduced.matches && !curl.src) curl.src = "./genzo-moustache.webp?v=20";
      if (!reduced.matches && !life.src) life.src = "./genzo-vivant.webp?v=20";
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
        detail.src = "./lecture/" + movement.prop + ".webp?v=20";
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
      const twirl =
        movement.twirlAge !== undefined &&
        movement.twirlAge > 0.125 &&
        curl.complete &&
        curl.naturalWidth &&
        !direction.taunt &&
        !direction.talking
          ? (coin ? 12 : 0) + Math.min(11, Math.round(movement.twirlAge * 4) - 1)
          : undefined;
      el.classList.toggle("twirl", twirl !== undefined);
      if (twirl !== undefined) {
        if (last !== 2000 + twirl) {
          page.print(undefined, undefined);
          lastPage = undefined;
          last = 2000 + twirl;
          el.classList.remove("reading", "gesture", "approach", "returning", "alive", "finale");
          el.style.backgroundImage = "";
          el.style.backgroundPosition = ((twirl % 12) * 100) / 11 + "% " + (coin ? 100 : 0) + "%";
        }
        return;
      }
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
      const question =
        close !== undefined && movement.prop === "scroll" ? direction.episode?.question : undefined;
      if (last === key && question === lastPage) return;
      if (question || lastPage) page.print(close, question);
      lastPage = question;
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
      page.close();
      reduced.removeEventListener("change", loadExtra);
      base.onload = approach.onload = leave.onload = extra.onload = life.onload = finale.onload = null;
    };
  }, [mode]);
  return (
    <div
      data-playing={!voice.lobby || undefined}
      className={"theatre " + mode + (center ? " center" : "")}
      role="img"
      aria-label="Maître Genzō sur la scène du dojo"
    >
      <div ref={anchor} className="actorSpace">
        {portrait && <span className="gilt" aria-hidden="true" />}
        <span aria-hidden="true" ref={cel} className="cel" />
      </div>
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}
