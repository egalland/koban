"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AudioLines, Check, ChevronDown, Home, RotateCcw, SkipForward } from "lucide-react";
import { type Board, type View, letters, amount } from "@/lib/types";
import { chronicle, type Chapter } from "@/lib/chronicle";
import { proclamation, curtainRise } from "@/lib/victory";
import type { Line } from "@/lib/lines";
import { cutLetters } from "./scene/cuts";
import { Coin, Mon } from "./marks";

// Keep the last reveal on the table. Use the server's elapsed time so a
// spectator or a player returning to a completed game sees the result directly.
export function useVictory(v: View) {
  const g = v.game;
  const round = g.phase === "end" && g.won > 0 ? g.round : "";
  const remaining = Math.max(0, curtainRise - (v.now - g.since));
  const [presented, show] = useState("");
  useEffect(() => {
    if (!round || presented === round || remaining === 0) return;
    const id = window.setTimeout(() => show(round), remaining);
    return () => window.clearTimeout(id);
  }, [round, remaining, presented]);
  return !!round && (presented === round || !remaining);
}

const { outlines, span } = cutLetters("VICTOIRE !");
const relief = outlines
  .flatMap(({ form, hole }) => (hole ? [form, hole] : [form]))
  .map((path) => "M" + path.map(([x, y]) => x + "," + -y).join("L") + "Z")
  .join("");
function Lacquer() {
  const h = Math.ceil(span / 2) + 12;
  return (
    <svg aria-hidden="true" className="victoryStamp" viewBox={[-h, -64, h * 2, 139].join(" ")}>
      <defs>
        <linearGradient id="victoryGold" x1="0" x2="0.05" y1="0" y2="1">
          <stop stopColor="#fffef0" />
          <stop offset=".435" stopColor="#fff1b1" />
          <stop offset=".452" stopColor="#ffcf60" />
          <stop offset=".91" stopColor="#eb8d20" />
          <stop offset="1" stopColor="#ffd971" />
        </linearGradient>
        <linearGradient id="gildedRim" x1="0" x2="0.4" y1="0" y2="1">
          <stop stopColor="#fffcb5" />
          <stop offset=".51" stopColor="#b56720" />
          <stop offset=".56" stopColor="#fff5bf" />
          <stop offset="1" stopColor="#ffba38" />
        </linearGradient>
        <path id="cutVictory" d={relief} fillRule="evenodd" />
        <clipPath id="victoryFoil">
          <path d={relief} clipRule="evenodd" />
        </clipPath>
        <linearGradient id="victorySpark">
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffbea" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g strokeLinejoin="round">
        <use href="#cutVictory" y="12" stroke="#1b0c0a" strokeWidth="9" />
        <use href="#cutVictory" y="9" stroke="#73250e" fill="#822710" strokeWidth="7" />
        <use href="#cutVictory" y="5" stroke="#c36719" strokeWidth="5" />
        <use href="#cutVictory" stroke="#582205" strokeWidth="7" />
        <use href="#cutVictory" stroke="url(#gildedRim)" strokeWidth="4" fill="url(#victoryGold)" />
      </g>
      <g clipPath="url(#victoryFoil)">
        <path className="foilLight" d="M-59 -70 H50 L-3 65 H-112Z" fill="url(#victorySpark)" />
      </g>
    </svg>
  );
}

type VictoryProps = {
  g: Board;
  spoken?: Line;
  replay?: () => void;
  quit: () => void;
};
export function Victory({ g, spoken, replay, quit }: VictoryProps) {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    // A mobile player may have scrolled to reach the validation button.
    if (!document.querySelector('[role="dialog"], dialog[open]')) {
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, []);
  const quote = proclamation(g).replace(/^Victoire ! /, "");
  const words = spoken?.act === "explain" ? g.fact : quote;
  return (
    <div className="proclamation">
      <div className="honour">
        <div className="finalTheme">
          <i />
          <Mon />
          Finale · {g.theme}
          <Mon />
          <i />
        </div>
        <h1 tabIndex={-1} ref={title}>
          <span className="sr">Victoire ! {amount(g.won)} kōbans</span>
          <Lacquer />
        </h1>
        <p className="goldCount" aria-hidden="true">
          <Coin />
          <strong>{amount(g.won)}</strong> kōbans
        </p>
        <blockquote>
          <p>
            <span>« {words} »</span>
            <span aria-hidden="true">« {quote} »</span>
            <span aria-hidden="true">« {g.fact} »</span>
          </p>
          <footer>Maître Genzō {spoken && <AudioLines aria-hidden="true" />}</footer>
        </blockquote>
        <div className="victoryActions">
          {replay ? (
            <button className="ink red" onClick={replay}>
              <RotateCcw />
              Rejouer
            </button>
          ) : (
            <span className="waiting">En attente de l’hôte…</span>
          )}
          <button onClick={quit} className="backHome">
            <Home /> Accueil
          </button>
        </div>
      </div>
    </div>
  );
}

const pieces = (n: number) => n + (n === 1 ? " pièce" : " pièces");
const which = (n: number) => (n === 8 ? "Finale" : "Question " + n);

function Distribution({ chapter }: { chapter: Chapter }) {
  const { tally: t, n, theme, unbet, lost, bonus, kept } = chapter;
  if (!t) return null;
  return (
    <section className="distribution" id="roundDistribution" aria-label={which(n)}>
      <div>
        <p className="roundTopic">
          {which(n)} · {theme}
        </p>
        <h3>{t.question}</h3>
        <p className="roundFact">{t.fact}</p>
      </div>
      <div className="lastWagers">
        {t.options.map((label, i) => (
          <div className={i === t.correct ? "goodWager" : ""} key={i}>
            <span>{i === t.correct ? <Check aria-label="Bonne réponse" /> : letters[i]}</span>
            <b>{label}</b>
            {t.sealOn === i && (
              <span title="Sceau du shōgun">
                <Mon />
                <span className="sr">Sceau du shōgun</span>
              </span>
            )}
            <strong>
              <Coin />
              {t.piles[i]}
            </strong>
          </div>
        ))}
        <p>
          {[
            lost > unbet ? pieces(lost - unbet) + (lost - unbet === 1 ? " tombée" : " tombées") : "",
            unbet ? pieces(unbet) + (unbet === 1 ? " non misée" : " non misées") : "",
            amount(kept) + (bonus ? " × 2 = " + amount(kept + bonus) : "") + " kōbans",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </section>
  );
}

// A column represents one question, including columns crossed without
// a wager. The line always tracks real coins before the shogun's bonus.
export function History({ g, scoreNotice }: { g: Board; scoreNotice: ReactNode }) {
  const { chapters, start, kept, lost, fallen, unbet, bonus, unknown } = chronicle(g);
  const [selected, select] = useState<number>();
  const current = chapters.find((c) => c.n === selected);
  const open = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected !== undefined)
      open.current?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  }, [selected]);
  const count = chapters.length;
  const track = chapters.reduce((s, c, i) => {
    const x = 100 * i,
      y = 52 * (1 - c.kept / start),
      before = 52 * (1 - c.start / start);
    return (
      s +
      " C " +
      (x + 18) +
      " " +
      before +
      " " +
      (x + 26) +
      " " +
      y +
      " " +
      (x + 50) +
      " " +
      y +
      " H " +
      (x + 100)
    );
  }, "M0 0");
  const description = unknown
    ? pieces(lost) + (lost === 1 ? " perdue" : " perdues")
    : [
        fallen ? pieces(fallen) + (fallen === 1 ? " tombée" : " tombées") : "",
        unbet ? pieces(unbet) + (unbet === 1 ? " non misée" : " non misées") : "",
      ]
        .filter(Boolean)
        .join(" · ");
  return (
    <>
      {count > 0 && (
        <section className="ledger" data-zone="history">
          <div className="ledgerIntro">
            <h2>Parcours du trésor</h2>
            <p>
              <span>
                <Coin />
                {pieces(kept)} {kept === 1 ? "sauvée" : "sauvées"} sur {start}
              </span>
              <span>{description || "Aucune perte"}</span>
              {!!bonus && (
                <b>
                  <Mon />
                  Sceau du shōgun ×2
                </b>
              )}
            </p>
          </div>
          <div className="journey" style={{ "--rounds": count } as CSSProperties}>
            <svg
              className="evolution"
              viewBox={`0 0 ${100 * count} 80`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="balanceFill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#ffbc46" stopOpacity=".26" />
                  <stop offset="1" stopColor="#fe9d19" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={track + " V80 H0Z"} fill="url(#balanceFill)" />
              <path
                d={track}
                fill="none"
                stroke="#e6af58"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {chapters.map((c) => {
              const { n, theme, skipped, kept, lost, tally } = c;
              const label =
                which(n) +
                (skipped
                  ? " sautée"
                  : " · " + theme + " · " + pieces(kept) + (lost ? " · perte de " + pieces(lost) : ""));
              return (
                <button
                  key={n}
                  type="button"
                  className={"milestone" + (skipped ? " bypass" : "")}
                  disabled={!tally}
                  aria-expanded={tally ? selected === n : undefined}
                  aria-label={label}
                  aria-controls={selected === n ? "roundDistribution" : undefined}
                  data-zone={"chapter" + n}
                  style={{ "--balance": (1 - kept / start) * 65 + "%" } as CSSProperties}
                  onClick={() => select(n === selected ? undefined : n)}
                >
                  <span className="roundNumber">
                    <i>{n}</i>
                    <span>{theme}</span>
                  </span>
                  <span className="trace">
                    <b>{skipped ? <SkipForward /> : kept}</b>
                  </span>
                  <small className={lost ? "debit" : ""}>
                    {skipped ? "Sautée" : lost ? "−" + lost : <Check />}
                  </small>
                </button>
              );
            })}
          </div>
          <div ref={open} className="inspectPanel">
            {current && <Distribution chapter={current} />}
            <div className="inspectRound">
              <button
                type="button"
                aria-expanded={!!current}
                onClick={() => select(current ? undefined : g.n)}
              >
                {current ? "Fermer le détail" : "Détail des mises"} <ChevronDown />
              </button>
              {!current && (
                <span>
                  Réponse {letters[g.correct]} · {g.options[g.correct]}
                </span>
              )}
            </div>
          </div>
        </section>
      )}
      {scoreNotice}
    </>
  );
}
