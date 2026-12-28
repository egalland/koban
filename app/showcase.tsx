"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Coins,
  Crown,
  Hourglass,
  Scan,
  MoveHorizontal,
  Pause,
  PersonStanding,
  Play,
  Rotate3D,
  RotateCcw,
  Shield,
  Smile,
  Star,
  Trophy,
  UsersRound,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Mon } from "./marks";
import { line, welcome, type Line } from "@/lib/lines";
import { curtainWords, intonation } from "@/lib/curtain";
import { comment, asideDelay } from "@/lib/interlude";
import { scenario, scenes, shelf, type Trick } from "@/lib/showcase";
import type { useVoice } from "@/lib/client";
import type { Sitting } from "./scene/showcase";
type Voice = ReturnType<typeof useVoice>;
const symbols = [
  Coins,
  Star,
  UsersRound,
  UsersRound,
  Hourglass,
  Coins,
  Coins,
  Coins,
  Coins,
  Shield,
  Shield,
  Hourglass,
  Star,
  Trophy,
  Trophy,
  Crown,
];
const turn = Math.PI * 2;
const face = 0.139;
const nameOf = (name: Trick) =>
  name === "beard" ? "Barbe" : [...shelf, ...scenes].find(([key]) => name === key)![1];

export function Visit({ open }: { open: () => void }) {
  return (
    <button className="visit" type="button" aria-haspopup="dialog" onClick={open}>
      <Rotate3D size={19} aria-hidden="true" /> Genzō en 3D
    </button>
  );
}

function sample(name: Trick, index: number): Line {
  const { curtain, exhibit } = scenario(name, index);
  if (curtain) {
    const { kind } = curtain;
    const lines = curtainWords[kind];
    return { ...line(lines[index % lines.length], 1, 0.93, 100, intonation[kind]), delay: 405 };
  }
  if (exhibit)
    return {
      ...comment(exhibit),
      extra: false,
      delay: Math.round(1000 * asideDelay(exhibit)),
    };
  return welcome[1];
}

export default function Showcase({ voice, close }: { voice: Voice; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"opening" | "live" | "print">("opening");
  const [tab, setTab] = useState<"props" | "scenes">("props");
  const [camera, setCamera] = useState({ yaw: face, tilt: 0.137 });
  const [framing, zoom] = useState<"full" | "portrait" | "hands">("full");
  const portrait = framing !== "full";
  const [pause, freeze] = useState(false);
  const [{ name, take, phrase }, setAction] = useState<{ name: Trick; take: number; phrase: Line }>({
    name: "coin",
    take: 0,
    phrase: sample("coin", 0),
  });
  const [portraitIndex, print] = useState(0);
  const last = useRef<Partial<Record<Trick, number>>>({});
  const [over, highlight] = useState<Trick>();
  const now: Sitting = {
    highlight,
    direction: voice,
    name,
    take,
    portrait,
    closeUp: framing === "hands",
    pause,
    ...camera,
    onCue: () => {
      if (voice.enabled && !pause) voice.tryLine(phrase);
    },
    select: (item) => {
      setTab("props");
      play(item);
    },
  };
  const current = useRef(now);
  const held = useRef<{ x: number; y: number; yaw: number; tilt: number; id: number } | undefined>(undefined);
  const live = mode === "live";
  const flat = mode === "print";
  useLayoutEffect(() => {
    current.current = now;
  });
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
      d.close();
    };
  }, []);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let closed = false;
    const fallback = () => {
      if (!closed) {
        setMode("print");
        dispose?.();
        dispose = undefined;
      }
    };
    const motion = () => {
      if (reduced.matches) fallback();
    };
    reduced.addEventListener("change", motion);
    if (reduced.matches) fallback();
    else
      import("./scene/showcase")
        .then(({ exhibition }) => {
          if (closed || !canvas.current || reduced.matches) return;
          dispose = exhibition(canvas.current, () => current.current, fallback);
          setMode("live");
        })
        .catch(fallback);
    return () => {
      closed = true;
      reduced.removeEventListener("change", motion);
      dispose?.();
    };
  }, []);
  const exit = () => {
    voice.endVisit();
    close();
  };
  const play = (next: Trick, forceVoice = false) => {
    const count = last.current[next] ?? 0;
    last.current[next] = count + 1;
    const nextLine = sample(next, count);
    setAction({ name: next, take: take + 1, phrase: nextLine });
    freeze(false);
    const id = [...shelf, ...scenes].findIndex(([n]) => n === next);
    print(next === "beard" ? 40 : 12 + id);
    if (forceVoice || voice.enabled) {
      if (live) voice.prepareLine();
      else voice.tryLine(nextLine);
    }
  };
  const rotate = (d: number) => {
    const yaw = camera.yaw + (turn * d) / 12;
    setCamera({ ...camera, yaw });
    print(((Math.round((yaw * 12) / turn) % 12) + 12) % 12);
  };
  const reset = () => {
    setCamera({ yaw: face + turn * Math.round((camera.yaw - face) / turn), tilt: 0.137 });
    print(0);
  };
  const text = phrase.text;
  const label = nameOf(name);
  return (
    <dialog
      className="greenroom"
      aria-label="Genzō en 3D"
      ref={dialog}
      onCancel={exit}
      onClick={(e) => {
        if (e.target === dialog.current) exit();
      }}
    >
      <div className="backstage">
        <button className="greenClose" onClick={exit} aria-label="Fermer">
          <X size={21} />
        </button>
        <div className="podium" data-portrait={portrait}>
          <div className="backSun" aria-hidden="true" />
          <div
            className="turntable"
            data-prop={live && over ? over : undefined}
            tabIndex={0}
            role="group"
            aria-roledescription="vue panoramique"
            aria-label="Fais glisser pour tourner ou touche la barbe de Genzō ou un objet sur la table. Les flèches du clavier font pivoter le plateau."
            title={
              live && over
                ? nameOf(over)
                : live
                  ? "Fais glisser pour tourner ou touche une pièce du décor ou sa barbe"
                  : "Fais glisser pour tourner"
            }
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") rotate(-1);
              else if (e.key === "ArrowRight") rotate(1);
              else if (e.key === "Home") reset();
              else return;
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              if (held.current || e.button !== 0) return;
              held.current = { x: e.clientX, y: e.clientY, id: e.pointerId, ...camera };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const h = held.current;
              if (!h || h.id !== e.pointerId) return;
              if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 6) return;
              const scale = 5.65 / e.currentTarget.clientWidth;
              const yaw = h.yaw + (e.clientX - h.x) * scale;
              const tilt = Math.min(0.36, Math.max(-0.1, h.tilt + (e.clientY - h.y) * scale * 0.127));
              setCamera({ yaw, tilt });
              print(((Math.round((yaw * 12) / turn) % 12) + 12) % 12);
            }}
            onLostPointerCapture={(e) => {
              if (held.current?.id === e.pointerId) held.current = undefined;
            }}
          >
            {flat ? (
              <div
                className="printed"
                role="img"
                aria-label={
                  "Genzō · " + (portraitIndex < 12 ? "vue à " + portraitIndex * 30 + " degrés" : label)
                }
                style={{
                  transform: portrait
                    ? "translate(" +
                      (-50 - 15.96 * Math.cos(portraitIndex < 12 ? (portraitIndex * Math.PI) / 6 : face)) +
                      "%, 0)"
                    : undefined,
                  backgroundPosition:
                    ((portraitIndex % 8) * 100) / 7 + "% " + Math.floor(portraitIndex / 8) * 20 + "%",
                }}
              />
            ) : (
              <>
                <canvas ref={canvas} aria-label="Genzō en pied" role="img" />
                <div className="arriving" />
              </>
            )}
          </div>
          <div className="framing">
            <button onClick={() => zoom("full")} aria-pressed={!portrait}>
              <PersonStanding size={17} />
              En pied
            </button>
            <button
              onClick={() => zoom("portrait")}
              aria-pressed={framing === "portrait" || (flat && portrait)}
            >
              <UserRound size={15} />
              Portrait
            </button>
            {live && (
              <button
                onClick={() => zoom("hands")}
                aria-pressed={framing === "hands"}
                title="Suivre la prise en gros plan"
              >
                <Scan size={16} /> Mains
              </button>
            )}
          </div>
          <div className="turnControls">
            <button
              type="button"
              className="beardCue"
              title="Genzō consulte sa barbe"
              aria-pressed={name === "beard"}
              data-over={live && over === "beard" ? true : undefined}
              onClick={() => {
                setTab("props");
                play("beard");
              }}
            >
              <svg
                width="20"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5C8 3 6 9 2 6c1 5 7 6 10 2 3 4 9 3 10-2-4 3-6-3-10-1Z" />
                <path d="M5 10c0 6 5 7 9 11 0-5 5-6 5-11M10 12l3 4m2-4-1 1" />
              </svg>
              Barbe
            </button>
            <button onClick={() => rotate(-1)} aria-label="Tourner à gauche">
              <ChevronLeft size={20} />
            </button>
            <button onClick={reset} title="Recentrer" aria-label="Revenir de face">
              <MoveHorizontal size={17} />
              {flat ? "12 angles" : "360°"}
            </button>
            <button onClick={() => rotate(1)} aria-label="Tourner à droite">
              <ChevronRight size={20} />
            </button>
            {live && (
              <button
                className="stopFrame"
                onClick={() => {
                  if (!pause) voice.endVisit();
                  freeze(!pause);
                }}
                title={pause ? "Reprendre" : "Arrêt sur image"}
                aria-label={pause ? "Reprendre" : "Arrêt sur image"}
              >
                {pause ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
          </div>
        </div>
        <section className="dressing">
          <header>
            <div className="stamp">
              <Mon />
            </div>
            <div>
              <small>Les coulisses du dojo</small>
              <h2>Maître Genzō</h2>
            </div>
          </header>
          <div className="trayTabs" role="group" aria-label="Choisir une animation">
            <button aria-pressed={tab === "props"} onClick={() => setTab("props")}>
              <Clapperboard size={17} />
              Accessoires
            </button>
            <button aria-pressed={tab === "scenes"} onClick={() => setTab("scenes")}>
              <Smile size={17} />
              Réactions
            </button>
          </div>
          <div className="trays">
            {tab === "props" ? (
              <div className="relics">
                {shelf.map(([key, label], i) => (
                  <button
                    type="button"
                    key={key}
                    data-over={live && over === key ? true : undefined}
                    aria-pressed={name === key}
                    onClick={() => play(key)}
                  >
                    <span
                      className="tokenImage"
                      aria-hidden="true"
                      style={{
                        backgroundPosition: ((i % 4) * 100) / 3 + "% " + Math.floor(i / 4) * 50 + "%",
                      }}
                    />
                    <b>{label}</b>
                  </button>
                ))}
              </div>
            ) : (
              <div className="encoreGrid">
                {scenes.map(([key, label], i) => {
                  const Icon = symbols[i];
                  return (
                    <button key={key} aria-pressed={name === key} onClick={() => play(key)}>
                      <Icon aria-hidden="true" size={16} />
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="catchphrase">
            <button
              aria-pressed={voice.enabled}
              aria-label={voice.enabled ? "Couper la voix de Genzō" : "Activer la voix de Genzō"}
              title={voice.enabled ? "Couper la voix" : "Écouter Genzō"}
              onClick={() => (voice.enabled ? voice.toggle() : play(name, true))}
            >
              {voice.talking ? (
                <AudioLines size={21} />
              ) : voice.enabled ? (
                <Volume2 size={21} />
              ) : (
                <VolumeX size={21} />
              )}
            </button>
            <p aria-live="polite" aria-atomic="true">
              {text}
            </p>
            <button aria-label={"Rejouer · " + label} title="Rejouer" onClick={() => play(name)}>
              <RotateCcw size={19} />
            </button>
          </div>
        </section>
      </div>
    </dialog>
  );
}
