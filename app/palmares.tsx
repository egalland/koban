"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { Trophy, ChevronRight, LogIn, LogOut, LockKeyhole, Globe2, Medal, RefreshCw } from "lucide-react";
import { read, save } from "@/lib/client";
import type { View } from "@/lib/types";
import { guestBook, addReceipts, numberLabel, winsLabel, type Scores } from "@/lib/score";
import { gameApi, onPages, siteOrigin } from "@/lib/addresses";
import { Coin } from "./marks";

const slot = "palmares.invite";
const cached = () => guestBook(read(slot));

export function useScores(view: View | null, visible: boolean) {
  const [recorded, mark] = useState("");
  const result = view?.game.phase === "end" ? view.game.round : "";
  const [scores, setScores] = useState<Scores | null>(null);
  const [guest, setGuest] = useState(() => guestBook(""));
  const [localOnly, setLocalOnly] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const requestId = useRef(0);
  const memory = useRef(guest);

  // L’hôte peut déjà avoir relancé la partie quand le second appareil revient.
  const receipts = JSON.stringify(view?.receipts || []);
  useEffect(() => {
    let active = true;
    const sync = () => {
      const previous = read(slot);
      const start = previous ? guestBook(previous) : memory.current;
      const next = addReceipts(start, JSON.parse(receipts));
      if (next !== start) {
        save(slot, JSON.stringify(next));
        if (read(slot) !== JSON.stringify(next)) setLocalOnly(true);
      }
      memory.current = next;
      if (active) setGuest(next);
    };
    if (navigator.locks) void navigator.locks.request("koban." + slot, sync).catch(sync);
    else sync();
    const update = (e: StorageEvent) => {
      if (e.key === "koban." + slot) {
        memory.current = cached();
        setGuest(memory.current);
      }
    };
    window.addEventListener("storage", update);
    return () => {
      active = false;
      window.removeEventListener("storage", update);
    };
  }, [receipts]);

  const load = useCallback(
    async (alias?: string | null) => {
      const req = ++requestId.current;
      setError("");
      setSaving(alias !== undefined);
      try {
        const response = await fetch(gameApi("/api/scores"), {
          method: alias === undefined ? "GET" : "POST",
          cache: "no-store",
          headers: alias === undefined ? undefined : { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: alias === undefined ? undefined : JSON.stringify({ alias }),
        });
        const data = (await response.json()) as Scores | { error: string };
        if (requestId.current !== req) return;
        if ("error" in data) setError(data.error || "Palmarès inaccessible.");
        else {
          setScores(data);
          mark(result);
        }
      } catch {
        if (requestId.current === req) setError("Palmarès inaccessible. Vérifie ta connexion.");
      } finally {
        if (requestId.current === req) setSaving(false);
      }
    },
    [result],
  );
  const home = !view;
  useEffect(() => {
    if (!home && !result && !visible) return;
    const refresh = () => {
      if (!document.hidden) void load();
    };
    const id = window.setTimeout(refresh, 0);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [result, home, visible, load]);

  return {
    current: result === recorded,
    scores,
    personal: scores?.signedIn ? scores.personal : guest,
    localOnly,
    error,
    load,
    saving,
  };
}
type ScoreState = ReturnType<typeof useScores>;

export function ScoreNotice({
  stats,
  open,
  credit,
}: {
  stats: ScoreState;
  open: () => void;
  credit: View["credit"];
}) {
  const { personal, scores, error } = stats;
  const ready =
    scores && stats.current && !error && (scores.signedIn ? credit === "account" : credit === "guest");
  if (credit === "spectator")
    return (
      <p className="hint spectator">
        Mises déjà closes à ton arrivée. La prochaine partie comptera pour toi.
      </p>
    );
  return (
    <button type="button" className="recordLink" onClick={open}>
      <Trophy aria-hidden="true" />
      <span>{ready ? (scores.signedIn ? "Mon palmarès" : "Sur cet appareil") : "Voir mon palmarès"}</span>
      {ready && (
        <b>
          {winsLabel(personal.wins)} · {numberLabel(personal.total)} kōbans
        </b>
      )}
      <ChevronRight aria-hidden="true" />
    </button>
  );
}

export function Palmares({ stats, nick, home }: { stats: ScoreState; nick: string; home: boolean }) {
  const [rank, tab] = useState(false);
  const { scores, personal, localOnly, error, load, saving } = stats;
  const name = scores?.alias || nick;
  return (
    <div className="palmares">
      <div className="choices" aria-label="Affichage du palmarès">
        <button aria-pressed={!rank} onClick={() => tab(false)}>
          <Trophy />
          Mes scores
        </button>
        <button aria-pressed={rank} onClick={() => tab(true)}>
          <Medal />
          Classement
        </button>
      </div>
      {error && (
        <div className="retry" role="alert">
          {error}{" "}
          <button onClick={() => void load()}>
            <RefreshCw />
            Réessayer
          </button>
        </div>
      )}
      {!scores ? (
        !error && <p role="status">Lecture du palmarès…</p>
      ) : rank ? (
        <>
          <p className="hint">
            Les 10 premiers par nombre de victoires. En cas d’égalité, les gains cumulés départagent les
            joueurs.
          </p>
          {scores.ranking.length ? (
            <div className="ranks">
              <div className="rankHead">
                <span>Rang et pseudo</span>
                <span>Victoires</span>
                <span>Kōbans</span>
              </div>
              <ol>
                {scores.ranking.map((r, i) => {
                  const place =
                    scores.ranking.findIndex((other) => other.wins === r.wins && other.total === r.total) + 1;
                  return (
                    <li key={i} className={r.mine ? "mine" : ""}>
                      <span>
                        <b>{place}</b>
                        <span>
                          {r.alias}
                          {r.mine ? " (toi)" : ""}
                        </span>
                      </span>
                      <strong>{numberLabel(r.wins)}</strong>
                      <span>{numberLabel(r.total)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <div className="noRank">
              <Trophy />
              <b>La première place est libre</b>
              <p>Une victoire et un pseudo public suffisent pour entrer au classement.</p>
            </div>
          )}
          {scores.signedIn ? (
            <button
              className="access publishScore"
              aria-pressed={!!scores.alias}
              disabled={saving}
              onClick={() => void load(scores.alias ? null : nick)}
            >
              {scores.alias ? <Globe2 /> : <LockKeyhole />}
              <span>
                {scores.alias ? "Pseudo public" : "Apparaître au classement"} · {name}
                <small>
                  {scores.alias
                    ? "Ton pseudo, tes victoires et tes gains sont visibles. Désactive pour les masquer."
                    : "En activant, tu rends publics ton pseudo, tes victoires et tes gains. Ton compte reste privé."}
                </small>
              </span>
              <span className={"switch " + (scores.alias ? "on" : "")} aria-hidden="true" />
            </button>
          ) : (
            <p className="hint">Connecte-toi depuis « Mes scores » pour participer au classement.</p>
          )}
        </>
      ) : (
        <>
          <div className="sourceScore">
            <strong>{nick}</strong>
            <span>
              {scores.signedIn
                ? "Compte ChatGPT"
                : "Invité · " + (localOnly ? "cette session" : "ce navigateur")}
            </span>
          </div>
          <div className="scoreGold">
            <div>
              <Trophy aria-hidden="true" />
              <strong>{numberLabel(personal.wins)}</strong>
              <span>{personal.wins > 1 ? "Victoires" : "Victoire"}</span>
            </div>
            <div>
              <Coin />
              <strong>{numberLabel(personal.total).replaceAll("\u202f", "\u2009")}</strong>
              <span>Kōbans cumulés</span>
            </div>
          </div>
          <div className="secondaryScore">
            <span>Parties terminées</span>
            <b>{numberLabel(personal.played)}</b>
            <span>Meilleur gain</span>
            <b>{numberLabel(personal.best)} kōbans</b>
          </div>
          <p className="hint">
            Une finale gagnée rapporte tout le trésor à chaque joueur, bonus du sceau inclus.
          </p>
          {scores.signedIn ? (
            <p className="confidential">
              {scores.alias ? (
                <>
                  <Globe2 />
                  Pseudo public · {scores.alias}
                </>
              ) : (
                <>
                  <LockKeyhole />
                  Scores privés
                </>
              )}
            </p>
          ) : (
            <p className="guestHint">
              {localOnly ? "Stockage bloqué. Ces résultats dureront le temps de la page. " : ""}
              {onPages()
                ? "Tes résultats invités restent sur ce navigateur. Pour jouer avec ton compte et participer au classement, ouvre Kōban sur ChatGPT avant de commencer."
                : "Connecte-toi avant de jouer pour retrouver tes prochains gains sur tous tes appareils. Les scores invités restent ici."}
            </p>
          )}
          {home ? (
            <a
              target="_top"
              className={scores.signedIn ? "logout" : "ink red signIn"}
              href={onPages() ? siteOrigin + "/#palmares" : scores.accountPath}
            >
              {scores.signedIn ? (
                <>
                  <LogOut />
                  Se déconnecter
                </>
              ) : (
                <>
                  <LogIn />
                  {onPages() ? "Jouer sur le site ChatGPT" : "Se connecter avec ChatGPT"}
                </>
              )}
            </a>
          ) : (
            <p className="hint">Gère ta connexion depuis l’accueil.</p>
          )}
        </>
      )}
    </div>
  );
}
