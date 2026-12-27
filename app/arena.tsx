"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
  type CSSProperties,
} from "react";
import {
  AudioLines,
  Check,
  Plus,
  Minus,
  MousePointer2,
  Volume2,
  Crown,
  Hourglass,
  UsersRound,
  Clapperboard,
  FlaskConical,
  Landmark,
  Trees,
  Earth,
  ChefHat,
  Music,
  Palette,
  Trophy,
  Timer,
  RotateCcw,
  Coins,
  HandCoins,
  Play,
  SkipForward,
  Infinity as Infinite,
  BookOpen,
} from "lucide-react";
import { letters, amount, sum, colors, CAP, ended, type View, type Point, type Board } from "@/lib/types";
import type { useRoom, useVoice } from "@/lib/client";
import { Coin, Kabuto, Torii, Mon } from "./marks";
type Room = ReturnType<typeof useRoom>;
type Voice = ReturnType<typeof useVoice>;
const icons: Record<string, React.ElementType> = {
  Japon: Torii,
  Histoire: Landmark,
  Nature: Trees,
  Géographie: Earth,
  Cinéma: Clapperboard,
  Cuisine: ChefHat,
  Sciences: FlaskConical,
  Musique: Music,
  Arts: Palette,
  Sports: Trophy,
};
const phaseName = {
  theme: "Choix du thème",
  lobby: "Salon",
  think: "Réflexion",
  bet: "Mises",
  suspense: "Verdict",
  answer: "Résultat",
  end: "Résultat",
};
function Team({ v }: { v: View }) {
  return (
    <div className="team">
      {v.people.map((p, i) => (
        <div key={p.id} style={{ "--player": colors[p.color] } as CSSProperties}>
          <span>
            <Kabuto />
          </span>
          {p.name}
          {v.me === p.id && " (toi)"}
          {!i && <Crown aria-label="Hôte" />}
        </div>
      ))}
    </div>
  );
}
function Gauge({ g, seconds }: { g: Board; seconds: number }) {
  const progress = g.until ? Math.min(1, (1000 * seconds) / (g.until - g.since)) : 1;
  return (
    <div
      className={"gauge " + (seconds <= 5 && g.until && g.phase !== "suspense" ? "urgent" : "")}
      style={{ "--progress": progress * 360 + "deg" } as CSSProperties}
    >
      <strong>{g.until ? g.phase === "suspense" ? <Hourglass /> : seconds : <Infinite />}</strong>
      <b>{phaseName[g.phase]}</b>
    </div>
  );
}
function Gold({ count }: { count: number }) {
  return (
    <div className="gold" aria-hidden="true">
      {Array.from({ length: Math.min(count, 5) }, (_, i) => (
        <div key={i} style={{ height: Math.min(36, 9 + 4 * Math.floor((count - i - 1) / 5)) }} />
      ))}
    </div>
  );
}
function Course({ g }: { g: Board }) {
  return (
    <div className="course">
      <b>{g.n === 8 ? "Finale" : "Question " + g.n + " / 8"}</b>
      <div>
        {Array.from({ length: 8 }, (_, i) => {
          const entry = g.history.find((h) => h.n === i + 1);
          const skipped = g.history.find((h) => h.skip && h.n === i);
          return (
            <i
              key={i}
              className={
                entry
                  ? entry.saved
                    ? "cleared"
                    : "lost"
                  : skipped
                    ? "skipped"
                    : g.n === i + 1
                      ? "current"
                      : ""
              }
              title={skipped ? "Question sautée" : "Question " + (i + 1)}
            >
              {entry ? entry.saved ? <Check /> : <span>×</span> : skipped ? <SkipForward /> : i + 1}
            </i>
          );
        })}
      </div>
    </div>
  );
}
function pointerAt(root: HTMLElement, x: number, y: number): Point {
  const area = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]");
  const target = area && root.contains(area) ? area : root;
  const r = target.getBoundingClientRect();
  const cap = (f: number) => Math.min(1, Math.max(0, f));
  return {
    zone: target.dataset.zone || "stage",
    x: cap((x - r.left) / r.width),
    y: cap((y - r.top) / r.height),
  };
}
function SharedCursors({ v }: { v: View }) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    function paint() {
      const root = layer.current;
      if (!root) return;
      const frame = root.getBoundingClientRect();
      for (const point of v.cursors) {
        const node = root.querySelector<HTMLElement>('[data-pointer="' + point.player + '"]');
        const zone = root.parentElement?.querySelector<HTMLElement>('[data-zone="' + point.zone + '"]');
        if (!node) continue;
        const r = zone?.getBoundingClientRect() || frame;
        const x = r.left - frame.left + point.x * r.width;
        const y = r.top - frame.top + point.y * r.height;
        node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
        node.classList.toggle("flip", x > frame.width - 125);
      }
    }
    paint();
    window.addEventListener("resize", paint);
    return () => window.removeEventListener("resize", paint);
  }, [v]);
  return (
    <div className="pointers" ref={layer} aria-hidden="true">
      {v.cursors.map((c) => {
        const p = v.people.find((u) => u.id === c.player);
        return p ? (
          <span key={p.id} data-pointer={p.id} style={{ color: colors[p.color] }}>
            <MousePointer2 fill="currentColor" />
            <b style={{ background: colors[p.color] }}>
              {p.name}
              {c.drag ? (
                <>
                  <Coin />
                  {amount(c.drag)}
                </>
              ) : null}
            </b>
          </span>
        ) : null;
      })}
    </div>
  );
}
type Grab = { index: number; x: number; y: number; started: boolean; pointer: number; amount: number };
export default function Arena({
  room,
  voice,
  share,
  showInvite,
  quit,
  notify,
}: {
  room: Room;
  voice: Voice;
  share: ReactNode;
  showInvite: () => void;
  quit: () => void;
  notify: (s: string) => void;
}) {
  const v = room.view!,
    g = v.game,
    { act, seconds } = room;
  const host = v.people[0].id === v.me,
    solo = v.solo;
  const [unit, select] = useState(5),
    [drag, setDrag] = useState<Grab | null>(null);
  const grabbed = useRef<Grab | null>(null),
    prevent = useRef(0);
  const active = g.phase === "bet",
    done = ended(g.phase),
    think = g.phase === "think";
  const theme = g.phase === "theme",
    last = g.n === 8,
    bonusIndex = g.n <= 4 ? 0 : 1;
  const left = g.total - sum(g.piles);
  const step = last ? 50 : unit;
  useEffect(() => {
    select(5);
    prevent.current = 0;
    setDrag(null);
    grabbed.current = null;
    window.scrollTo(0, 0);
  }, [g.round]);
  useEffect(() => {
    if (!active) {
      grabbed.current = null;
      setDrag(null);
    }
  }, [active]);
  function move(from: number, to: number, size = step) {
    if (!active || Date.now() < prevent.current) return;
    if (to >= 0 && from === -1 && !left && !last)
      return notify("Tout l’or est placé. Utilise − ou déplace une pile.");
    act({ action: "move", from, to, amount: size });
  }
  function grab(e: PointerEvent<HTMLElement>, index: number) {
    if (!active || e.button !== 0 || !(index < 0 ? left : g.piles[index])) return;
    const rect = e.currentTarget;
    rect.setPointerCapture(e.pointerId);
    grabbed.current = {
      index,
      x: e.clientX,
      y: e.clientY,
      started: false,
      pointer: e.pointerId,
      amount: Math.min(step, index === -1 ? left : g.piles[index]),
    };
  }
  function trace(e: PointerEvent<HTMLElement>) {
    const ref = grabbed.current;
    const { clientX: x, clientY: y } = e;
    if (ref?.pointer === e.pointerId && (ref.started || Math.hypot(x - ref.x, y - ref.y) > 6)) {
      ref.started = true;
      setDrag({ ...ref, x, y });
    }
    if (!solo) {
      const p = pointerAt(e.currentTarget, x, y);
      if (ref?.started) p.drag = ref.amount;
      room.point.current = p;
    }
  }
  function release(e: PointerEvent<HTMLElement>) {
    const ref = grabbed.current;
    if (!ref || ref.pointer !== e.pointerId) return;
    setDrag(null);
    grabbed.current = null;
    if (!ref.started) return;
    const target = pointerAt(e.currentTarget, e.clientX, e.clientY);
    room.point.current = target;
    const to =
      target.zone === "bank" ? -1 : target.zone.startsWith("option") ? Number(target.zone.slice(6)) : -2;
    if (to !== ref.index && to >= -1) move(ref.index, to);
    prevent.current = Date.now() + 150;
  }
  const speech = (
    <button
      aria-label="Relire la réplique"
      title="Relire la réplique"
      className="repeat"
      onClick={voice.replay}
    >
      {voice.talking ? <AudioLines className="talk" /> : <Volume2 />}
    </button>
  );
  const portrait = (
    <div className={"portrait " + (voice.talking ? "talking" : "")} role="img" aria-label="Maître Genzō" />
  );
  const players = (
    <div className="roster">
      <Team v={v} />
      <button className="inviteMore" onClick={showInvite}>
        <Plus />
        Inviter
      </button>
    </div>
  );
  const wonAll = g.won === g.total && g.n < 8;
  return (
    <main
      className={"playfield " + g.phase}
      onPointerDown={trace}
      onPointerMove={trace}
      onPointerUp={release}
      onPointerLeave={() => {
        if (!grabbed.current) room.point.current = null;
      }}
      onPointerCancel={() => {
        grabbed.current = null;
        setDrag(null);
        room.point.current = null;
      }}
    >
      {room.offline && <div className="connection">Reconnexion au salon…</div>}
      {g.phase === "lobby" ? (
        <div className="waitroom wrap">
          <div className="waitBanner">
            <img src="/koban.webp" alt="Kōban" />
            <h1>{v.title}</h1>
          </div>
          <section className="lobbyCard">
            <div data-zone="team">
              <h2>
                <UsersRound />
                Ton équipe{" "}
                <small>
                  {v.people.length} / {CAP}
                </small>
              </h2>
              <Team v={v} />
              <p className="hint">
                Tous les joueurs misent sur les mêmes trappes et partagent le même trésor.
              </p>
            </div>
            <div data-zone="invite">{share}</div>
          </section>
          {host ? (
            <button
              className="ink red start"
              disabled={v.people.length < 2}
              onClick={() => act({ action: "start" })}
            >
              <Play />
              {v.people.length === 1 ? "En attente d’un joueur" : "Démarrer la partie"}
            </button>
          ) : (
            <p className="waiting">En attente du lancement par {v.people[0].name}…</p>
          )}
        </div>
      ) : (
        <div className="board wrap">
          <div className="hud" data-zone="progress">
            <Course g={g} />
            <div className="treasure">
              <Coin />
              <div>
                <small>{done ? "Or sauvé" : "Trésor"}</small>
                <b>{amount(done ? g.won : g.total)}</b>
              </div>
              {g.seal && (
                <span className="medal" title={g.n < 5 ? "Sceau du shōgun" : "Gain doublé en finale"}>
                  <Mon />
                  {g.n >= 5 ? "×2" : ""}
                </span>
              )}
            </div>
          </div>
          <div className="speaker" data-zone="question">
            {portrait}
            <section className="bubble">
              <div className="source">
                Maître Genzō {speech}
                {g.theme && <span>{g.theme}</span>}
              </div>
              <h1>{theme ? g.quip : g.question}</h1>
              {done && <p>{g.fact}</p>}
            </section>
            {!done && <Gauge g={g} seconds={seconds} />}
          </div>
          {theme ? (
            <section className="themePanel">
              <h2>{solo ? "Choisis ton thème" : "Vote pour un thème"}</h2>
              <div className="twoThemes">
                {g.themes.map((name, i) => {
                  const Icon = icons[name] || BookOpen;
                  const votes = v.people.filter((u) => g.votes[u.id] === i);
                  return (
                    <button
                      key={i}
                      data-zone={"theme" + i}
                      aria-pressed={g.votes[v.me] === i}
                      onClick={() => act({ action: "vote", to: i })}
                    >
                      <Icon />
                      <strong>{name}</strong>
                      {!solo && (
                        <small>{votes.length ? votes.map((q) => q.name).join(" · ") : "Aucun vote"}</small>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="explain">
                {last
                  ? "Deux trappes. Mise tout l’or sur une seule réponse."
                  : solo
                    ? "La question sera tirée au sort à la fin du temps."
                    : "La majorité décide. En cas d’égalité, l’hôte tranche."}
              </div>
            </section>
          ) : (
            <>
              <div className={"traps n" + g.options.length}>
                {g.options.map((answer, i) => {
                  const count = g.piles[i],
                    yes = done && g.correct === i;
                  return (
                    <article
                      key={g.round + i}
                      className={
                        "trap " + (count ? "filled " : "") + (done ? (yes ? "correct" : "drop") : "")
                      }
                      data-zone={"option" + i}
                    >
                      <button
                        className="face"
                        aria-label={letters[i] + " · " + answer + (active ? " • Miser" : "")}
                        aria-disabled={!active}
                        onClick={() => move(-1, i)}
                      >
                        <span className="letter">{yes ? <Check /> : letters[i]}</span>
                        <b>{answer}</b>
                      </button>
                      <div className="pit">
                        <div className="hatch" />
                        <button
                          className="pile"
                          disabled={!active}
                          onPointerDown={(e) => grab(e, i)}
                          onClick={() => move(-1, i)}
                          aria-label={"Mise " + letters[i] + ", " + amount(count)}
                        >
                          <Gold count={count} />
                          <strong>{count ? amount(count) : "0"}</strong>
                        </button>
                      </div>
                      {!done ? (
                        <div className="adjust">
                          <button
                            title="Reprendre la mise"
                            aria-label={"Reprendre sur " + letters[i]}
                            disabled={!active || !count}
                            onClick={() => move(i, -1)}
                          >
                            <Minus />
                          </button>
                          {g.n <= 4 && g.seal ? (
                            <button
                              disabled={!active || !count}
                              className={"seal " + (g.on === i ? "selected" : "")}
                              aria-label={"Placer le sceau sur " + letters[i]}
                              aria-pressed={g.on === i}
                              title="Fixer le sceau sur cette trappe"
                              onClick={() => act({ action: "seal", to: i })}
                            >
                              <Mon />
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            title="Ajouter une mise"
                            aria-label={"Ajouter sur " + letters[i]}
                            disabled={!active || (!last && !left)}
                            onClick={() => move(-1, i)}
                          >
                            <Plus />
                          </button>
                        </div>
                      ) : (
                        <span className="outcome">
                          {yes ? "Bonne réponse" : count ? "− " + amount(count) : "Trappe vide"}
                        </span>
                      )}
                    </article>
                  );
                })}
              </div>
              {!done ? (
                <div className="wager" data-zone="bank">
                  <button
                    className="reserve"
                    onPointerDown={(e) => grab(e, -1)}
                    onClick={() => {
                      if (active && Date.now() >= prevent.current)
                        notify("Choisis un montant puis touche une réponse, ou fais glisser l’or.");
                    }}
                  >
                    <Coin />
                    <div>
                      <small>À miser</small>
                      <strong>{amount(left)}</strong>
                    </div>
                  </button>
                  {last ? (
                    <div className="allIn">Tout ou rien</div>
                  ) : (
                    <div className="stakes">
                      {[1, 5, 10, 50].map((n) => (
                        <button
                          key={n}
                          aria-pressed={unit === n}
                          disabled={g.phase === "suspense"}
                          onClick={() => select(n)}
                        >
                          {n === 50 ? "Tout" : amount(n)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="tools">
                    {!last && (
                      <button
                        title="Bonus temps"
                        disabled={!active || !g.bonus[bonusIndex]}
                        onClick={() => act({ action: "bonus" })}
                      >
                        <Timer />
                        +10 s
                      </button>
                    )}
                    <button
                      disabled={!active || left === g.total}
                      aria-label="Reprendre toutes les mises"
                      title="Tout reprendre"
                      onClick={() => act({ action: "clear" })}
                    >
                      <RotateCcw />
                    </button>
                  </div>
                  {g.phase === "suspense" ? (
                    <strong className="waiting">La bonne réponse est…</strong>
                  ) : host ? (
                    <button
                      className="ink red confirm"
                      disabled={active && left !== 0}
                      onClick={() => act({ action: think ? "ready" : "validate" })}
                    >
                      {think ? (
                        <>
                          <Play />
                          Miser maintenant
                        </>
                      ) : (
                        <>
                          <Check />
                          Valider les mises
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="waiting">
                      {think ? "Réflexion en équipe" : "L’hôte valide les mises"}
                    </span>
                  )}
                </div>
              ) : (
                <section className={"verdict " + (!g.won ? "defeat" : "")}>
                  <div className="resultTitle">
                    {g.phase === "end" ? (
                      g.won ? (
                        <Trophy />
                      ) : (
                        <Coins />
                      )
                    ) : g.skip ? (
                      <SkipForward />
                    ) : (
                      <HandCoins />
                    )}
                    <div>
                      <h2>
                        {g.phase === "end"
                          ? g.won
                            ? "Victoire ! " + amount(g.won) + " kōbans"
                            : "Trésor perdu"
                          : g.skip
                            ? "Coup parfait · Question " + (g.n + 1) + " sautée"
                            : wonAll
                              ? "Coup parfait !"
                              : amount(g.won) + " kōbans sauvés"}
                      </h2>
                      <p>
                        {g.quip}
                        {left > 0 && " " + amount(left) + " kōbans non misés ont été perdus."}
                      </p>
                    </div>
                  </div>
                  {host ? (
                    <button
                      className="ink red"
                      onClick={() => act({ action: g.phase === "end" ? "reset" : "next" })}
                    >
                      {g.phase === "end" ? (
                        <>
                          <RotateCcw />
                          Rejouer
                        </>
                      ) : g.n + (g.skip ? 2 : 1) === 8 ? (
                        "Jouer la finale"
                      ) : (
                        "Question suivante"
                      )}
                    </button>
                  ) : (
                    <span className="waiting">En attente de l’hôte…</span>
                  )}
                  {g.phase === "end" && (
                    <button className="homeLink" onClick={quit}>
                      Accueil
                    </button>
                  )}
                </section>
              )}
              {think || active ? (
                <div className="explain">
                  {last
                    ? "Une seule trappe, sans limite de temps."
                    : think
                      ? "Observe les réponses. Les mises ouvriront dans " + seconds + " s."
                      : left
                        ? "Touche une réponse ou glisse l’or. Laisse une trappe vide."
                        : "Tout est placé. Ajuste tes mises avec − et +."}
                  {g.seal && g.n <= 4 && (
                    <span> Le sceau suit la plus grosse mise. Touche-le pour le fixer.</span>
                  )}
                </div>
              ) : null}
              {g.phase === "end" && (
                <div className="recap">
                  {g.history.map((r) => (
                    <div key={r.n}>
                      <b>
                        {r.n} · {r.theme}
                      </b>
                      {amount(r.saved)}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {!solo && (
            <div className="activity">
              {players}
              {g.moves.length > 0 && (
                <div className="events" aria-live="polite">
                  {g.moves.slice(0, 3).map((m) => (
                    <span key={m.id}>
                      <b style={{ color: colors[m.color] }}>{m.name}</b> {m.what}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {drag && (
        <div className="moving" style={{ left: drag.x, top: drag.y }}>
          <Coin />
          {amount(drag.amount)}
        </div>
      )}
      {!solo && <SharedCursors v={v} />}
    </main>
  );
}
