import { useCallback, useEffect, useRef, useState } from "react";
import type { Command, Listing, Point, Reply, Session, View } from "./types";
import { Narrator, reading, welcome, hurry, mise, frenchVoices } from "./narrator";

const sessionKey = "koban.salons.1";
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
  const r = await fetch("/api/game", {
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
        await fetch("/api/game", { cache: "no-store", signal: AbortSignal.timeout(6500) })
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
    void list();
    const id = setInterval(() => {
      if (!document.hidden) void list();
    }, 6000);
    return () => clearInterval(id);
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
          void open({ ...current, action: "sync", point: null });
        }
      }
    } catch {}
  }, [open]);
  function act(c: Command) {
    const session = sess.current;
    if (!session || !live.current) return;
    const cmd = { ...session, ...c, op: crypto.randomUUID(), round: live.current.game.round };
    const ticket = mode.current;
    queue.current = queue.current.then(async () => {
      if (mode.current !== ticket) return;
      for (let attempt = 0; attempt < 2; attempt++) {
        const start = Date.now();
        try {
          const reply = await send(cmd);
          if (mode.current === ticket) accept(reply, start);
          return;
        } catch {
          if (attempt && mode.current === ticket) notify("Mauvaise connexion. Vérifie la dernière mise.");
        }
      }
    });
  }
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
      const delay = document.hidden
        ? 4800
        : v.solo
          ? 11000
          : moving
            ? 135
            : v.game.phase === "lobby"
              ? 720
              : 340;
      if (start - previous < delay && timeout > 0) {
        scheduled = window.setTimeout(poll, 60);
        return;
      }
      running = true;
      previous = start;
      const cmd: Command = { ...sess.current, action: "sync" };
      if (!v.solo && (moving || start - heartbeat.current > 7500)) {
        cmd.point = moving ? point.current : null;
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
        if (!stopped) scheduled = window.setTimeout(poll, failed ? 1500 : 55);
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
  return { view, seconds, open, act, leave, rooms, list, loading, offline, point };
}

export function useVoice(v: View | null, seconds: number, notify: (s: string) => void) {
  const [n] = useState(() => new Narrator());
  const [enabled, on] = useState(false),
    [talking, speaking] = useState(false),
    [speed, rate] = useState(1);
  const [available, setAvailable] = useState<string[]>([]),
    [chosen, pick] = useState("");
  useEffect(() => {
    n.speaking = speaking;
    n.error = () => {
      on(false);
      save("voice", "0");
      notify("Voix française indisponible ici. Essaie une voix dans les réglages du jeu.");
    };
    n.speed = Number(read("speed", "1")) || 1;
    rate(n.speed);
    n.voice = read("speaker");
    pick(n.voice);
    const refresh = () => setAvailable(frenchVoices().map((v) => v.name));
    refresh();
    on(read("voice") === "1");
    window.speechSynthesis?.addEventListener?.("voiceschanged", refresh);
    return () => {
      n.stop();
      window.speechSynthesis?.removeEventListener?.("voiceschanged", refresh);
    };
  }, [n, notify]);
  function replay() {
    if (!enabled) {
      on(true);
      save("voice", "1");
    }
    n.speak(v ? reading(v.game, v.solo) : welcome);
  }
  function toggle() {
    if (enabled) {
      n.stop();
      on(false);
      save("voice", "0");
    } else replay();
  }
  const cue = v ? v.id + v.game.round + v.game.phase : "";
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
    if (v.game.phase === "bet" && last.endsWith("think")) n.speak(mise(v.game.n === 8), true);
    else n.speak(reading(v.game, v.solo));
  }, [cue, v, enabled, n]);
  useEffect(() => {
    if (enabled && v?.game.phase === "bet" && seconds === 5 && warned.current !== cue) {
      warned.current = cue;
      n.speak(hurry, true);
    }
  }, [seconds, v, enabled, cue, n]);
  return {
    enabled,
    talking,
    toggle,
    replay,
    speed,
    available,
    chosen,
    setSpeed: (s: number) => {
      rate(s);
      n.speed = s;
      save("speed", String(s));
    },
    choose: (name: string) => {
      pick(name);
      n.voice = name;
      save("speaker", name);
    },
  };
}
