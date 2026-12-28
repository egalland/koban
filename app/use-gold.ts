"use client";
import { useCallback, useLayoutEffect, useEffect, useRef, useState, type PointerEvent } from "react";
import type { useRoom } from "@/lib/client";
import { box, hit, cell, zoneId, type Field, type Pick } from "@/lib/placement";
import { pickCoins } from "@/lib/coins";
import { sum, type Point } from "@/lib/types";
function pointerAt(root: HTMLElement, x: number, y: number): Point {
  const area = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]");
  const target = area && root.contains(area) ? area : root;
  const r = target.getBoundingClientRect();
  const cap = (n: number) => Math.min(1, Math.max(0, n));
  return {
    zone: target.dataset.zone || "stage",
    x: cap((x - r.left) / r.width),
    y: cap((y - r.top) / r.height),
  };
}
export function useGold(room: ReturnType<typeof useRoom>, notify: (s: string) => void) {
  const v = room.view!,
    g = v.game,
    active = g.phase === "bet",
    last = g.n === 8;
  const { act, locate } = room;
  const [choice, choose] = useState({ round: g.round, size: 1 }),
    [grabbed, setGrabbed] = useState({ round: g.round, count: 0 });
  const unit = g.round === choice.round ? choice.size : 1;
  const drag = active && g.round === grabbed.round ? grabbed.count : 0;
  const select = (size: number) => choose({ round: g.round, size });
  const setDrag = useCallback((count: number) => setGrabbed({ round: g.round, count }), [g.round]);
  const left = g.total - sum(g.piles),
    step = last ? 50 : unit;
  const pointer = useRef<HTMLDivElement>(null),
    root = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<Field>({ view: v, local: null, hover: -2 });
  useLayoutEffect(() => {
    field.current.view = v;
  }, [v]);
  const carrying = useCallback(() => field.current.carrying, []);
  const holding = !!g.hands?.length || drag > 0;
  const prevent = useRef(0);
  const visible = g.options.length > 0;
  useEffect(() => {
    if (!visible) return;
    let closed = false;
    let cleanup: (() => void) | undefined;
    void import("./scene/table")
      .then((mod) => {
        if (!closed && canvas.current) cleanup = mod.table(canvas.current, () => field.current);
      })
      .catch(() => {
        if (!closed) notify("Le plateau n’a pas pu se charger. Les boutons de mise restent disponibles.");
      });
    return () => {
      closed = true;
      cleanup?.();
    };
  }, [visible, notify]);
  const clear = useCallback(
    (h: Pick) => {
      if (field.current.local !== h) return;
      field.current.local = null;
      field.current.hover = -2;
      setDrag(0);
    },
    [setDrag],
  );
  const cancel = useCallback(() => {
    const h = field.current.local;
    if (h && !h.pending) {
      prevent.current = Date.now() + 170;
      clear(h);
      void act({ action: "cancel", grip: h.grip, point: null });
    }
    locate(null);
  }, [act, clear, locate]);
  useEffect(() => {
    prevent.current = 0;
    window.scrollTo(0, 0);
  }, [g.round]);
  useEffect(() => {
    if (!active) {
      field.current.local = null;
      field.current.hover = -2;
      locate(null);
      return;
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    const hide = () => {
      if (document.hidden) cancel();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [active, cancel, locate]);
  function move(from: number, to: number) {
    if (!active || Date.now() < prevent.current) return;
    if (to >= 0 && from === -1 && !left && !last)
      return notify("Tout l’or est placé. Utilise − ou déplace une pile.");
    void act({ action: "move", from, to, amount: step });
  }
  function grab(e: PointerEvent<HTMLElement>, index: number) {
    if (
      !active ||
      e.button !== 0 ||
      !e.isPrimary ||
      !root.current ||
      field.current.local ||
      !(index < 0 ? left : g.piles[index])
    )
      return;
    const x = e.clientX,
      y = e.clientY;
    const el = e.currentTarget,
      zone = index < 0 ? root.current.querySelector<HTMLElement>(".treasury") : el;
    if (!zone) return;
    const coin = hit(g, index, x, y, box(zone.getBoundingClientRect()));
    if (coin === undefined) return;
    const ids = pickCoins(g, index, step, coin);
    if (!ids.length) return;
    const grip = crypto.randomUUID();
    el.setPointerCapture(e.pointerId);
    const point = { ...pointerAt(root.current, x, y), drag: ids.length, grip };
    const h: Pick = {
      index,
      pointer: e.pointerId,
      start: { x, y },
      grip,
      ids,
      moved: false,
      pending: false,
      point,
    };
    field.current.local = h;
    locate(point);
    setDrag(ids.length);
    void act({ action: "lift", from: index, coin, grip, amount: step, point }).then((reply) => {
      if (field.current.local !== h || h.pending) return;
      const real = reply?.view?.game.hands?.find((q) => q.player === v.me && q.grip === grip);
      if (!real) {
        clear(h);
        locate(null);
        prevent.current = Date.now() + 180;
      } else {
        h.ids = real.ids;
        setDrag(h.ids.length);
      }
    });
  }
  function trace(e: PointerEvent<HTMLElement>) {
    const h = field.current.local,
      x = e.clientX,
      y = e.clientY;
    if (!root.current || (h && e.pointerId !== h.pointer)) return;
    const p = pointerAt(root.current, x, y);
    if (h && !h.pending) {
      h.moved ||= Math.hypot(x - h.start.x, y - h.start.y) > 4;
      p.grip = h.grip;
      p.drag = h.ids.length;
      h.point = p;
      const n = pointer.current;
      if (n) {
        const overTray = p.zone.startsWith("tray");
        const left = Math.max(52, Math.min(x + (overTray ? 22 : 0), innerWidth - 52));
        const top = overTray && y < innerHeight - 62 ? y + 42 : y > 96 ? y - 68 : y + 44;
        n.style.transform = "translate3d(" + left + "px," + top + "px,0) translate(-50%,-50%)";
        n.style.visibility = "visible";
      }
    }
    field.current.hover = active ? zoneId(p.zone) : -2;
    if (!v.solo || h) locate(p);
  }
  function release(e: PointerEvent<HTMLElement>) {
    const h = field.current.local;
    if (!root.current || !h || h.pointer !== e.pointerId || h.pending) return;
    const dest = pointerAt(root.current, e.clientX, e.clientY);
    const to = zoneId(dest.zone);
    const place = h.moved && to >= -1;
    let slot: number | undefined;
    if (to >= 0 && dest.zone.startsWith("tray")) slot = cell(dest.x, dest.y);
    if (h.moved) prevent.current = Date.now() + 170;
    h.point = dest;
    h.pending = true;
    locate(dest);
    field.current.hover = -2;
    setDrag(0);
    if (pointer.current) pointer.current.style.visibility = "hidden";
    void act({ action: place ? "drop" : "cancel", grip: h.grip, to, slot, point: dest }).then(() => clear(h));
  }
  const bindings = {
    ref: root,
    onPointerMove: trace,
    onPointerDown: trace,
    onPointerUp: release,
    onPointerCancel: cancel,
    onLostPointerCapture: () => {
      if (field.current.local && !field.current.local.pending) cancel();
    },
    onPointerLeave: () => {
      if (!field.current.local) {
        locate(null);
        field.current.hover = -2;
      }
    },
  };
  return {
    carrying,
    unit,
    select,
    left,
    step,
    pointer,
    canvas,
    move,
    grab,
    bindings,
    holding,
    drag,
    prevent,
  };
}
