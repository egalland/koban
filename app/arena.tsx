"use client";
import { useLayoutEffect, useRef, type ReactNode, type CSSProperties } from "react";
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
import { letters, amount, colors, CAP, ended, type View, type Board } from "@/lib/types";
import { episodeOf } from "@/lib/interlude";
import { Presenter } from "./presenter";
import { Visit } from "./showcase";
import { useGold } from "./use-gold";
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
export default function Arena({
  room,
  voice,
  share,
  scoreNotice,
  showInvite,
  visit,
  quit,
  notify,
}: {
  room: Room;
  voice: Voice;
  share: ReactNode;
  scoreNotice: ReactNode;
  showInvite: () => void;
  visit?: () => void;
  quit: () => void;
  notify: (s: string) => void;
}) {
  const v = room.view!,
    g = v.game,
    { act, seconds } = room;
  const host = v.people[0].id === v.me,
    solo = v.solo;
  const { carrying, unit, select, left, pointer, canvas, move, grab, bindings, holding, drag, prevent } =
    useGold(room, notify);
  const active = g.phase === "bet",
    done = ended(g.phase),
    think = g.phase === "think";
  const theme = g.phase === "theme",
    last = g.n === 8,
    bonusIndex = g.n <= 4 ? 0 : 1;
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
  const kept = done ? g.piles[g.correct] : 0;
  const lost = g.total - kept;
  const fall = lost - left;
  const aside = voice.taunt?.text || (done && voice.animated && g.curtain && g.quip);
  return (
    <main className={"playfield " + g.phase + (drag ? " dragging" : "")} {...bindings}>
      {room.offline && <div className="connection">Reconnexion au salon…</div>}
      {g.phase === "lobby" ? (
        <div className="waitroom wrap">
          {/* Keep the same WebGL stage when the host starts the timed vote. */}
          <div key="presenter" className="lobbyHost">
            {visit && (
              <>
                <Presenter voice={voice} phase={g.phase} center />
                <Visit open={visit} />
              </>
            )}
          </div>
          <div className="waitBanner">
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
            {!done && <Gauge g={g} seconds={seconds} />}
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
          <div key="presenter" className="speaker" data-zone="question">
            <Presenter
              voice={voice}
              phase={g.phase}
              episode={episodeOf(g, v.now)}
              carrying={carrying}
              mood={done ? (g.won ? (kept === g.total ? 0.69 : (0.67 * kept) / g.total - 0.25) : -0.61) : 0}
              piles={g.phase === "bet" ? g.piles : undefined}
              verdict={done ? g.correct / Math.max(1, g.options.length - 1) : undefined}
            />
            <div className="actorGap" aria-hidden="true" />
            <section className="bubble">
              <div
                className="source"
                data-ending={g.phase === "end" && aside ? true : undefined}
                data-tease={aside ? voice.taunt?.kind || g.curtain?.kind : undefined}
              >
                <b className="speakerName">Maître Genzō</b> {speech}
                {g.theme && !aside && <span>{g.theme}</span>}
                <em className="quip" role="status" aria-atomic="true">
                  {aside && <strong key={voice.taunt?.at ?? g.round}>{aside}</strong>}
                </em>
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
                      data-spoken={voice.choice === name || undefined}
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
              <section className="felt" aria-label="Plateau de mise" data-zone="felt">
                <canvas className="tableView" ref={canvas} aria-hidden="true" />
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
                          data-spoken={((think || active) && voice.choice === answer) || undefined}
                          aria-label={letters[i] + " · " + answer + (active ? " • Miser" : "")}
                          aria-disabled={!active}
                          onClick={() => move(-1, i)}
                        >
                          <span className="letter">{yes ? <Check /> : letters[i]}</span>
                          <b>{answer}</b>
                        </button>
                        <div className="pit" data-zone={"tray" + i}>
                          <button
                            className="pile"
                            disabled={!active}
                            onPointerDown={(e) => grab(e, i)}
                            onClick={() => move(-1, i)}
                            aria-label={"Mise " + letters[i] + ", " + amount(count)}
                          >
                            <span className="sr">{count} pièces</span>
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
                            <strong className={"pileValue " + (count ? "" : "noGold")}>
                              {count ? amount(count) : "0"}
                            </strong>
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
                    <div className="cashBox">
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
                          <span>
                            {left} pièce{left > 1 ? "s" : ""}
                          </span>
                        </div>
                      </button>
                      <button
                        className="treasury"
                        data-zone="gold"
                        disabled={!active || !left}
                        onPointerDown={(e) => grab(e, -1)}
                        aria-label={"Prendre l’or · " + left + " pièces disponibles"}
                        onClick={() => {
                          if (active && Date.now() >= prevent.current)
                            notify("Maintiens la pièce et glisse-la sur une réponse.");
                        }}
                      />
                    </div>
                    <div className="wagerBar">
                      {last ? (
                        <div className="allIn">Tout ou rien</div>
                      ) : (
                        <div className="stakes" data-zone="size">
                          <span>Par prise</span>
                          {[1, 5, 10, 50].map((n) => (
                            <button
                              key={n}
                              aria-label={
                                n === 50 ? "Tout" : n + " pièce" + (n > 1 ? "s" : "") + " · " + amount(n)
                              }
                              title={n === 50 ? "Tout le trésor" : amount(n) + " kōbans"}
                              aria-pressed={unit === n}
                              disabled={g.phase === "suspense"}
                              onClick={() => select(n)}
                            >
                              {n === 50 ? (
                                "Tout"
                              ) : (
                                <>
                                  <Coin />
                                  {n}
                                </>
                              )}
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
                          disabled={!active || left === g.total || holding}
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
                          disabled={active && (left !== 0 || holding)}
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
                  </div>
                ) : null}
              </section>
              {done && (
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
                        {g.won > kept
                          ? "Sceau intact · " + amount(kept) + " kōbans × 2"
                          : lost === 0
                            ? kept === 1
                              ? "La dernière pièce est sauvée !"
                              : "Les " + kept + " pièces sont sauvées."
                            : [
                                kept === 1 ? "1 pièce sauvée" : kept ? kept + " pièces sauvées" : "",
                                fall === 1 ? "1 pièce tombée" : fall > 0 ? fall + " pièces tombées" : "",
                                left ? amount(left) + " kōbans non misés" : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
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
                        ? "Glisse les pièces ou touche une réponse. Garde une trappe vide."
                        : "Déplace les pièces entre les trappes ou reprends-les avec −."}
                  {g.seal && g.n <= 4 && <span> Touche le sceau pour le fixer.</span>}
                </div>
              ) : null}
              {g.phase === "end" && scoreNotice}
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
      {drag > 0 && (
        <div ref={pointer} className="moving">
          <Coin />
          {amount(drag)}
        </div>
      )}
      {!solo && <SharedCursors v={v} />}
    </main>
  );
}
