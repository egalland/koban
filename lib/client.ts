import { gameApi } from "./addresses";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Command, Listing, Point, Reply, Session, View } from "./types";
import { Narrator, reading, welcome, hurry, frenchVoices } from "./narrator";
import { continuing, episodeOf } from "./interlude";
import { banterLine } from "./banter";
import { quizPreview, mise, type Line } from "./lines";

const sessionKey = "koban.salons.1";
const lastAside = "koban.rire.1";
// Retain only the last cue's opaque ID in this tab, never the player's actions.
function rememberedAside(id?: string) {
  try {
    if (id) sessionStorage.setItem(lastAside, id);
    return id || sessionStorage.getItem(lastAside) || "";
  } catch {
    return id || "";
  }
}
export const read = (key: string, def = "") => {
  try {
    return localStorage.getItem("koban." + key) || def;
  } catch {
    return def;
  }
};
export const save = (key: string, value: string) => {
  try {
    localStorage.setItem("koban." + key, value);
  } catch {}
};
const keep = (s: Session | null) => {
  try {
    if (s) sessionStorage.setItem(sessionKey, JSON.stringify(s));
    else sessionStorage.removeItem(sessionKey);
  } catch {}
};
async function send(c: Command): Promise<Reply> {
  const r = await fetch(gameApi("/api/game"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(c),
    cache: "no-store",
    signal: AbortSignal.timeout(8500),
  });
  if (r.status >= 500) throw Error();
  return await r.json();
}
export function useRoom(notify: (s: string) => void) {
  const [rooms, setRooms] = useState<Listing[] | null>(null);
  const [loading, setLoading] = useState(false),
    [offline, setOffline] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const [seconds, setSeconds] = useState(0);
  const live = useRef<View | null>(null),
    sess = useRef<Session | null>(null),
    offset = useRef(0);
  const mode = useRef(0),
    queue = useRef(Promise.resolve()),
    point = useRef<Point | null>(null);
  const lastSent = useRef<Point | null>(null),
    heartbeat = useRef(0);
  const remaining = () =>
    Math.max(0, Math.ceil(((live.current?.game.until || 0) - Date.now() - offset.current) / 1000));
  const accept = useCallback(
    (response: Reply, began: number) => {
      const v = response.view;
      if (
        v &&
        (!live.current ||
          v.id !== live.current.id ||
          v.version > live.current.version ||
          (v.version === live.current.version && v.now >= live.current.now))
      ) {
        const end = Date.now();
        if (end - began < 1800 || !live.current) offset.current = v.now - (end + began) / 2;
        if (live.current?.game.round !== v.game.round) point.current = null;
        live.current = v;
        setView(v);
        setSeconds(remaining());
        setOffline(false);
      }
      if (response.error) notify(response.error);
      if (response.expired) {
        ++mode.current;
        sess.current = null;
        keep(null);
        live.current = null;
        setView(null);
        setLoading(false);
      }
    },
    [notify],
  );
  const list = useCallback(async () => {
    try {
      const data: Reply = await (
        await fetch(gameApi("/api/game"), { cache: "no-store", signal: AbortSignal.timeout(6500) })
      ).json();
      if (data.rooms) {
        setRooms(data.rooms);
        setOffline(false);
      } else setOffline(true);
    } catch {
      setOffline(true);
    }
  }, []);
  const inside = !!view;
  useEffect(() => {
    if (inside) return;
    const start = window.setTimeout(list, 0);
    const id = setInterval(() => {
      if (!document.hidden) void list();
    }, 6000);
    return () => {
      clearInterval(id);
      window.clearTimeout(start);
    };
  }, [inside, list]);
  const open = useCallback(
    async (c: Command) => {
      setLoading(true);
      const ticket = ++mode.current;
      try {
        const start = Date.now(),
          reply = await send(c);
        if (mode.current !== ticket) return false;
        if (reply.session) {
          sess.current = reply.session;
          keep(reply.session);
          heartbeat.current = 0;
        }
        accept(reply, start);
        if (reply.view) {
          window.scrollTo(0, 0);
          return true;
        }
      } catch {
        notify("Connexion impossible. Réessaie dans un instant.");
      } finally {
        if (mode.current === ticket) setLoading(false);
      }
      return false;
    },
    [accept, notify],
  );
  useEffect(() => {
    try {
      const value = sessionStorage.getItem(sessionKey);
      if (value && !location.hash.startsWith("#salon=")) {
        const current: Session = JSON.parse(value);
        if (current.room && current.key) {
          sess.current = current;
          const id = window.setTimeout(
            () => void open({ ...current, action: "sync", point: null, resume: true }),
            0,
          );
          return () => window.clearTimeout(id);
        }
      }
    } catch {}
  }, [open]);
  const act = useCallback(
    (c: Command): Promise<Reply | undefined> => {
      const session = sess.current;
      if (!session || !live.current) return Promise.resolve(undefined);
      const cmd = { ...session, ...c, op: crypto.randomUUID(), round: live.current.game.round };
      const ticket = mode.current;
      const op = queue.current.then(async () => {
        if (mode.current !== ticket) return;
        for (let attempt = 0; attempt < 2; attempt++) {
          const start = Date.now();
          try {
            const reply = await send(cmd);
            if (mode.current === ticket) {
              accept(reply, start);
              return reply;
            }
            return;
          } catch {
            if (attempt && mode.current === ticket) notify("Mauvaise connexion. Vérifie la dernière mise.");
          }
        }
      });
      queue.current = op.then(
        () => {},
        () => {},
      );
      return op;
    },
    [accept, notify],
  );
  const locate = useCallback((p: Point | null) => {
    point.current = p;
  }, []);
  function leave() {
    const current = sess.current;
    ++mode.current;
    keep(null);
    sess.current = null;
    live.current = null;
    setView(null);
    setRooms(null);
    point.current = null;
    setOffline(false);
    queue.current = Promise.resolve();
    if (current)
      void send({ ...current, action: "leave" })
        .then(() => list())
        .catch(() => {});
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!inside) return;
    let stopped = false,
      scheduled = 0,
      running = false,
      previous = 0;
    async function poll() {
      if (stopped || running || !sess.current || !live.current) return;
      const start = Date.now(),
        v = live.current;
      const timeout = v.game.until ? v.game.until - start - offset.current : Infinity;
      const moving = point.current !== lastSent.current;
      const holding = !!point.current?.grip;
      const delay = document.hidden
        ? 4000
        : v.solo
          ? holding
            ? 1550
            : 11000
          : moving
            ? 80
            : v.game.hands?.length
              ? 100
              : v.game.phase === "lobby"
                ? 620
                : v.game.phase === "bet"
                  ? 195
                  : 360;
      if (start - previous < delay && timeout > 0) {
        scheduled = window.setTimeout(
          poll,
          Math.max(12, Math.min(v.solo ? 100 : 38, delay - (start - previous), timeout)),
        );
        return;
      }
      running = true;
      previous = start;
      const cmd: Command = { ...sess.current, action: "sync" };
      if ((!v.solo || holding) && (moving || start - heartbeat.current > (holding ? 1750 : 5300))) {
        cmd.point = document.hidden ? null : point.current;
        lastSent.current = point.current;
        heartbeat.current = start;
      }
      let failed = false;
      try {
        const reply = await send(cmd);
        if (!stopped) accept(reply, start);
      } catch {
        if (!stopped) setOffline(true);
        failed = true;
      } finally {
        running = false;
        if (!stopped) scheduled = window.setTimeout(poll, failed ? 1500 : 20);
      }
    }
    function wake() {
      if (!document.hidden) {
        previous = 0;
        clearTimeout(scheduled);
        void poll();
      }
    }
    void poll();
    const clock = window.setInterval(() => setSeconds(remaining()), 100);
    document.addEventListener("visibilitychange", wake);
    return () => {
      stopped = true;
      clearTimeout(scheduled);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [inside, accept]);
  return { view, seconds, open, act, leave, rooms, list, loading, offline, locate };
}

export function useVoice(v: View | null, seconds: number, notify: (s: string) => void) {
  const [n] = useState(() => new Narrator());
  const [enabled, on] = useState(false),
    [sounds, switchSounds] = useState(true),
    [volume, setVolume] = useState(75),
    [objectLine, setObjectLine] = useState<{ round: string; phase: string; text: string }>(),
    [animated, animate] = useState(true),
    [spoken, speaking] = useState<Line>(),
    [speed, rate] = useState(1);
  const [available, setAvailable] = useState<string[]>([]),
    [chosen, pick] = useState("");
  useEffect(() => {
    n.subscribe(speaking, () => {
      on(false);
      save("voice", "0");
      notify("Voix française indisponible ici. Essaie une voix dans les réglages du jeu.");
    });
    n.configure(Math.min(1.3, Math.max(0.8, Number(read("speed", "1")) || 1)), read("speaker"));
    n.effects.setEnabled(read("foley", "1") !== "0");
    const stored = Number(read("foley-volume", "75"));
    const level = Number.isFinite(stored) ? Math.min(100, Math.max(0, stored)) : 75;
    n.effects.setVolume(level / 100);
    n.setReactions(read("reactions", "1") !== "0");
    const refresh = () => setAvailable(frenchVoices().map((v) => v.name));
    const init = window.setTimeout(() => {
      refresh();
      rate(n.speed);
      pick(n.voice);
      animate(n.reactions);
      switchSounds(n.effects.enabled);
      setVolume(level);
      on(read("voice") === "1");
    }, 0);
    window.speechSynthesis?.addEventListener?.("voiceschanged", refresh);
    return () => {
      window.clearTimeout(init);
      n.release();
      window.speechSynthesis?.removeEventListener?.("voiceschanged", refresh);
    };
  }, [n, notify]);
  useEffect(() => {
    if (!enabled && !sounds) return;
    const visibility = () => {
      if (document.hidden) n.effects.silence();
    };
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("pointerdown", n.unlock, true);
    document.addEventListener("keydown", n.unlock, true);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("pointerdown", n.unlock, true);
      document.removeEventListener("keydown", n.unlock, true);
    };
  }, [n, enabled, sounds]);
  function perform(lines: Line[]) {
    if (!enabled) {
      on(true);
      save("voice", "1");
    }
    n.speak(lines);
  }
  function toggle() {
    if (enabled) {
      n.stop();
      on(false);
      save("voice", "0");
    } else perform(v ? reading(v.game, v.solo, v.game.phase !== "end" || !v.game.won) : welcome);
  }
  const cue = v ? v.id + v.game.round + v.game.phase : "";
  const reveal = v && (v.game.phase === "answer" || v.game.phase === "end") ? v.game.curtain : undefined;
  const showId = v && reveal ? v.game.round + "-doors" : "";
  const [unfolding, setUnfolding] = useState("");
  const firstCurtain = useRef("");
  const elapsed = showId && v ? Math.max(0, v.now - v.game.since) : 0;
  useEffect(() => {
    // Share one arrival decision between the actor and the audio. Polling
    // and returning to a saved result must not start another performance.
    if (!showId || elapsed > 2100 || showId === firstCurtain.current || showId === rememberedAside()) return;
    firstCurtain.current = rememberedAside(showId);
  }, [showId, elapsed]);
  useEffect(() => {
    if (!showId || firstCurtain.current !== showId) return;
    const start = window.setTimeout(() => setUnfolding(showId), 0);
    const stop = window.setTimeout(() => setUnfolding(""), 8900);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
    };
  }, [showId]);
  const quip = v?.game.taunt;
  const onStage = v?.game.phase === "bet" || v?.game.phase === "suspense";
  const teaseId = v && quip && onStage ? v.game.round + "-" + quip.at : "";
  const [caption, setCaption] = useState("");
  const firstSeen = useRef({ key: "", start: 0 });
  const delivered = useRef("");
  useEffect(() => {
    delivered.current = rememberedAside();
  }, []);
  const phase = v?.game.phase;
  const at = quip?.at;
  const sampleTime = v?.now;
  useEffect(() => {
    if (!teaseId || at === undefined || sampleTime === undefined) return;
    if (firstSeen.current.key !== teaseId)
      firstSeen.current = { key: teaseId, start: performance.now() - Math.max(0, sampleTime - at) };
  }, [teaseId, at, sampleTime]);
  useEffect(() => {
    if (!teaseId) return;
    const left = 3250 - (performance.now() - firstSeen.current.start);
    if (left <= 0) return;
    setCaption(teaseId);
    const timer = window.setTimeout(() => setCaption(""), left);
    return () => window.clearTimeout(timer);
  }, [teaseId]);
  const played = useRef("");
  const warned = useRef("");
  useEffect(() => {
    if (played.current === cue) return;
    const last = played.current;
    played.current = cue;
    if (!cue) {
      n.stop();
      return;
    }
    if (!enabled || !v) return;
    if (v.game.phase === "think" || v.game.phase === "bet") n.prepareBanter();
    if (v.game.phase === "theme" || v.game.phase === "think") n.prepareMise(v.game.n === 8);
    if (
      v.game.phase === "suspense" &&
      quip &&
      n.reactions &&
      !n.voice &&
      ((delivered.current === teaseId && n.active && v.now - quip.at < 3900) ||
        (v.now - quip.at < 2400 && v.game.until - v.now >= 2360))
    ) {
      // An immediate validation or the gong can overtake a deposit in
      // transit. Give that line the suspense slot, exactly once.
      if (delivered.current !== teaseId) {
        delivered.current = rememberedAside(teaseId);
        n.speak([banterLine(quip)]);
      }
      return;
    }
    if (v.game.phase === "bet" && last.endsWith("think")) n.speak(mise(v.game.n === 8));
    else {
      const current = !showId || firstCurtain.current === showId;
      n.speak(reading(v.game, v.solo, current));
    }
  }, [cue, v, enabled, n, quip, teaseId, showId]);
  // A line belongs to the prop that is on camera. Speech, taunts and
  // the opening call all take precedence. No separate animation timer.
  const sceneRound = v?.game.round;
  const onRemark = useCallback(
    (line: Line) => {
      if (!animated || !sceneRound || !phase || !!teaseId || document.hidden) return true;
      if (enabled && n.active) return false;
      setObjectLine({ round: sceneRound, phase, text: line.text });
      if (enabled && !n.voice) n.speak([line], true);
      return true;
    },
    [animated, enabled, n, sceneRound, teaseId, phase],
  );
  useEffect(() => {
    if (!objectLine) return;
    const timer = window.setTimeout(() => setObjectLine(undefined), 2450);
    return () => window.clearTimeout(timer);
  }, [objectLine]);
  const playing = phase === "think" || phase === "bet";
  const carry = phase === "bet" && v && !!continuing(episodeOf(v.game));
  useEffect(() => {
    if (!playing || (phase === "bet" && !carry)) n.effects.silence();
  }, [playing, phase, n, carry]);
  const words = quip?.text;
  const kind = quip?.kind;
  useEffect(() => {
    if (
      !teaseId ||
      !words ||
      !kind ||
      at === undefined ||
      phase !== "bet" ||
      !enabled ||
      !animated ||
      chosen ||
      delivered.current === teaseId
    )
      return;
    let timer: number;
    const say = () => {
      if (document.hidden || performance.now() - firstSeen.current.start > 1750) return;
      if (!n.canQuip) {
        timer = window.setTimeout(say, 80);
        return;
      }
      delivered.current = rememberedAside(teaseId);
      n.speak([banterLine({ kind, at, text: words })]);
    };
    timer = window.setTimeout(say, 105);
    return () => window.clearTimeout(timer);
  }, [teaseId, phase, words, kind, at, n, enabled, animated, chosen]);
  useEffect(() => {
    if (enabled && v?.game.phase === "bet" && seconds === 5 && warned.current !== cue) {
      warned.current = cue;
      n.speak(hurry, true);
    }
  }, [seconds, v, enabled, cue, n]);
  return {
    enabled,
    talking: !!spoken,
    onSound: n.effects.play,
    onRemark,
    objectLine:
      animated && playing && objectLine?.round === sceneRound && objectLine?.phase === phase && !teaseId
        ? objectLine?.text
        : undefined,
    sounds,
    volume,
    toggleSounds: () => {
      const next = !sounds;
      n.effects.setEnabled(next);
      switchSounds(next);
      if (next) n.unlock();
      save("foley", next ? "1" : "0");
    },
    setVolume: (value: number) => {
      n.effects.setVolume(value / 100);
      setVolume(value);
      save("foley-volume", String(value));
    },
    lobby: !v || v.game.phase === "lobby",
    curtain: animated && showId && unfolding === showId ? reveal : undefined,
    taunt: animated && teaseId && caption === teaseId ? quip : undefined,
    rehearsal: !v && !!spoken && quizPreview.includes(spoken),
    spoken,
    choice: spoken?.act === "choice" ? spoken.text : undefined,
    pose: n.pose,
    direction: n.direction,
    animated,
    setAnimated: (active: boolean) => {
      n.setReactions(active);
      animate(active);
      save("reactions", active ? "1" : "0");
    },
    toggle,
    prepareLine: () => {
      n.stop();
      if (!enabled) {
        on(true);
        save("voice", "1");
      }
      n.unlock();
    },
    tryLine: (text: Line) => perform([text]),
    endVisit: () => n.stop(),
    preview: () => perform(quizPreview),
    speed,
    available,
    chosen,
    setSpeed: (s: number) => {
      rate(s);
      n.configure(s, n.voice);
      save("speed", String(s));
    },
    choose: (name: string) => {
      pick(name);
      n.configure(n.speed, name);
      save("speaker", name);
      if (enabled) n.speak(v ? reading(v.game, v.solo, v.game.phase !== "end" || !v.game.won) : welcome);
    },
  };
}
