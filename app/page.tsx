"use client";
import { inviteLink, onPages } from "@/lib/addresses";
import { Palmares, useScores, ScoreNotice } from "./palmares";
import { Presenter } from "./presenter";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  UsersRound,
  KeyRound,
  LockKeyhole,
  LockKeyholeOpen,
  Settings,
  Volume2,
  VolumeX,
  RefreshCw,
  ScrollText,
  Pencil,
  X,
  LogOut,
  Copy,
  Check,
  Plus,
  ChevronDown,
  AudioLines,
  Swords,
  Trophy,
  Drama,
  Clapperboard,
} from "lucide-react";
import { read, save, useRoom, useVoice } from "@/lib/client";
import { CAP, type Listing } from "@/lib/types";
import { Kabuto, Torii, Mon, Coin } from "./marks";
import Arena from "./arena";

type Pop = "scores" | "create" | "profile" | "rules" | "settings" | "leave" | "join" | "invite" | null;
const names = ["Rōnin", "Kitsune", "Tanuki", "Sakura", "Akira", "Kaede", "Kumo", "Tora", "Ren", "Yuki"];
const labels = {
  lobby: "En attente",
  theme: "En partie",
  think: "En partie",
  bet: "En partie",
  suspense: "En partie",
  answer: "En partie",
  end: "Terminée",
};

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const node = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = node.current!;
    d.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={node}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === node.current) close();
      }}
    >
      <div className="inner">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <Mon />
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
function Rules() {
  return (
    <div className="rules">
      <p>
        <b>Le trésor</b> • Tu commences avec 50 pièces de 5 000 kōbans fictifs. L’or qui survit à la huitième
        question est à toi.
      </p>
      <p>
        <b>Le thème</b> • Tu as 15 s pour choisir entre deux thèmes. En équipe, la majorité décide. À égalité,
        le vote de l’hôte tranche. Sans vote, Genzō tire au sort.
      </p>
      <p>
        <b>La réflexion</b> • Lis la question et les choix pendant 12 s. Tu peux ensuite miser pendant 45 s
        aux questions 1 à 4, puis 30 s aux questions 5 à 7. Un bonus de 10 s est disponible dans chacun de ces
        deux groupes.
      </p>
      <p>
        <b>Les trappes</b> • Prends 1, 5 ou 10 pièces, ou tout l’or. Glisse-les sur une trappe, entre deux
        trappes ou vers la réserve. Tu peux aussi toucher une réponse, + ou −. Laisse toujours une trappe
        vide. Seul l’or sur la bonne réponse est sauvé. Tout ce qui reste en réserve au gong est perdu.
      </p>
      <p>
        <b>Le sceau du shōgun</b> • Il suit ta plus grosse mise aux quatre premières questions. Touche le
        sceau d’une trappe jouée pour le fixer dessus. S’il survit jusqu’à la cinquième question, tes gains
        doublent en finale.
      </p>
      <p>
        <b>Le coup parfait</b> • Tout miser sur la bonne réponse te fait sauter une question. La finale reste
        obligatoire. Elle offre deux choix, sans chrono de mise. Tout l’or va sur une seule réponse.
      </p>
      <p>
        <b>En équipe</b> • Jusqu’à six personnes partagent le même trésor et voient les curseurs des autres.
        Chacun peut déplacer ses pièces au même moment. Une pièce tenue reste à son emplacement d’origine
        jusqu’à ce qu’elle soit posée. L’hôte peut lancer les mises et les valider en avance. Un salon
        verrouillé reste visible. Son code est obligatoire pour y entrer.
      </p>
      <p>
        <b>Le palmarès</b> • Une finale gagnée vaut une victoire et rapporte tout le trésor final à chaque
        participant, même en équipe. Le sceau est déjà inclus. Rejoindre après la clôture des mises ne
        rapporte rien pour ce verdict. Connecte-toi avant de jouer pour conserver les résultats sur ton
        compte.
      </p>
    </div>
  );
}
export default function Home() {
  const [pop, show] = useState<Pop>(null),
    [filter, setFilter] = useState(0),
    [code, changeCode] = useState("");
  const [target, setTarget] = useState<Listing | null>(null),
    [locked, lock] = useState(false);
  const [nick, name] = useState("Rōnin"),
    [draft, edit] = useState(""),
    [title, changeTitle] = useState("");
  const [message, setMessage] = useState(""),
    [rotating, rotate] = useState(false);
  const timer = useRef(0);
  const notify = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 3700);
  }, []);
  const room = useRoom(notify);
  const { view: v, open, act, rooms, loading, offline } = room;
  const stats = useScores(v, pop === "scores");
  const voice = useVoice(v, room.seconds, notify);
  const host = v && v.me === v.people[0].id;
  useEffect(() => {
    const init = window.setTimeout(() => {
      const start = read("name") || names[Math.floor(Math.random() * names.length)];
      name(start);
      save("name", start);
      edit(start);
    }, 0);
    const route = () => {
      if (location.hash === "#palmares") {
        show("scores");
        history.replaceState(null, "", location.pathname);
        return;
      }
      const match = location.hash.match(/^#salon=([a-z0-9]{6})$/i);
      if (match) {
        changeCode(match[1].toUpperCase());
        setTarget(null);
        show("join");
        history.replaceState(null, "", location.pathname);
      }
    };
    const routed = window.setTimeout(route, 0);
    window.addEventListener("hashchange", route);
    return () => {
      window.clearTimeout(init);
      window.clearTimeout(routed);
      window.removeEventListener("hashchange", route);
    };
  }, []);
  const hide = () => {
    show(null);
    setMessage("");
  };
  function prompt(which: Pop) {
    setMessage("");
    edit(nick);
    show(which);
    if (which === "create") {
      changeTitle("");
      lock(false);
    }
  }
  function persist() {
    const next = draft.trim() || nick;
    name(next);
    save("name", next);
    return next;
  }
  const cleanCode = (value: string) =>
    changeCode(
      value
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase()
        .slice(0, 6),
    );
  async function join(room?: Listing | null, typed = code, player = nick) {
    if (await open({ action: "join", room: room?.id, code: typed, name: player })) {
      hide();
      changeCode("");
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notify("Copié dans le presse-papiers.");
    } catch {
      notify("Sélectionne le code pour le copier.");
    }
  }
  const filtered = rooms?.filter((r) => filter === 0 || r.locked === (filter === 2));
  function refresh() {
    rotate(true);
    void room.list().then(() => setTimeout(() => rotate(false), 400));
  }
  const nickname = (
    <label className="field">
      Ton pseudo
      <input
        maxLength={20}
        autoComplete="nickname"
        value={draft}
        placeholder="Rōnin"
        onChange={(e) => edit(e.target.value)}
      />
    </label>
  );
  const codeField = (
    <input
      spellCheck={false}
      autoComplete="off"
      autoCapitalize="characters"
      maxLength={6}
      value={code}
      onChange={(e) => cleanCode(e.target.value)}
      aria-label="Code du salon"
      placeholder="Code du salon"
    />
  );
  const toast = message && (
    <div className="toast" role="status">
      {message}
    </div>
  );
  const sharing = v && (
    <div className="sharing">
      <div className="sharecode">
        <span>Code du salon</span>
        <button onClick={() => copy(v.code)} title="Copier le code">
          {v.code} <Copy />
        </button>
      </div>
      <button className="ink red" onClick={() => copy(inviteLink(location.origin, v.code))}>
        <Copy /> Copier le lien d’invitation
      </button>
      <button
        type="button"
        className="access"
        disabled={!host}
        onClick={() => act({ action: "lock", locked: !v.locked })}
      >
        {v.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
        <span>
          {v.locked ? "Salon verrouillé" : "Salon ouvert"}
          <small>
            {v.locked ? "Le code est obligatoire pour entrer." : "Tout le monde peut le rejoindre."}
          </small>
        </span>
        {host && <span className={"switch " + (v.locked ? "on" : "")} aria-hidden="true" />}
      </button>
    </div>
  );
  return (
    <div className={"screen" + (v ? " playing" : "")}>
      <header className="top">
        <div className="wrap">
          {!v ? (
            <button
              className="profile"
              onClick={() => prompt("profile")}
              aria-label={"Modifier le pseudo de " + nick}
            >
              <span className="crest">
                <Kabuto />
              </span>
              <b>{nick}</b>
              <Pencil />
            </button>
          ) : (
            <button className="exit" aria-label="Quitter" onClick={() => prompt("leave")}>
              <LogOut />
              <span>Quitter</span>
            </button>
          )}
          {v && !v.solo && (
            <button className="invite" onClick={() => prompt("invite")}>
              {v.locked ? <LockKeyhole /> : <UsersRound />}
              {v.code}
              <Copy />
            </button>
          )}
          <nav>
            {!v && (
              <button
                className="scoresNav"
                onClick={() => prompt("scores")}
                aria-label="Palmarès"
                title="Palmarès"
              >
                <Trophy aria-hidden="true" />
                <span>Palmarès</span>
              </button>
            )}
            <button onClick={() => prompt("rules")} aria-label="Règles du jeu">
              <ScrollText />
              <span>Règles du jeu</span>
            </button>
            <i />
            <button
              className="voicetoggle"
              aria-label={voice.enabled ? "Couper la voix de Genzō" : "Activer la voix de Genzō"}
              aria-pressed={voice.enabled}
              onClick={voice.toggle}
            >
              {voice.talking ? <AudioLines className="talk" /> : voice.enabled ? <Volume2 /> : <VolumeX />}
              <span>Voix de Genzō</span>
              <span className={"switch " + (voice.enabled ? "on" : "")} />
            </button>
            <button
              onClick={() => prompt("settings")}
              className="round"
              aria-label="Réglages de la voix et des bruitages"
            >
              <Settings />
            </button>
          </nav>
        </div>
      </header>
      {!v ? (
        <main>
          <section className="hero">
            {pop !== "settings" ? (
              <div className={"painting onAir" + (voice.enabled ? " voiced" : "")}>
                <Presenter voice={voice} phase="welcome" mood={0.72} portrait />
              </div>
            ) : (
              <div className="painting" />
            )}
            <div className="wrap">
              <div className="intro">
                <h1>
                  <picture>
                    <img width={1150} height={383} src="./koban.webp" alt="Kōban" fetchPriority="high" />
                  </picture>
                </h1>
                <div className="subtitle">
                  <span />
                  Le quiz du shōgun
                  <span />
                </div>
                <p>
                  8 questions pour sauver <strong>250 000 kōbans</strong>
                  <Coin />
                </p>
                <div className="launch">
                  <button
                    disabled={loading}
                    className="ink red"
                    onClick={() => void open({ action: "solo", name: nick })}
                  >
                    <Swords />
                    Jouer en solo
                  </button>
                  <button disabled={loading} className="ink" onClick={() => prompt("create")}>
                    <UsersRound />
                    Créer un salon
                  </button>
                </div>
                <form
                  className="join"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (code.length !== 6) return notify("Entre les six caractères du code.");
                    void join();
                  }}
                >
                  <KeyRound />
                  {codeField}
                  <button disabled={loading}>Rejoindre</button>
                </form>
              </div>
            </div>
          </section>
          <section className="directory wrap">
            <div className="directoryTitle">
              <h2>
                <Torii />
                Salons en ligne <span>{rooms?.length ?? "–"}</span>
              </h2>
              <div className="filters">
                {["Tous", "Ouverts", "Verrouillés"].map((item, i) => (
                  <button key={i} aria-pressed={filter === i} onClick={() => setFilter(i)}>
                    {item}
                  </button>
                ))}
                <button
                  className={"refresh " + (rotating ? "spin" : "")}
                  aria-label="Actualiser les salons"
                  onClick={refresh}
                >
                  <RefreshCw />
                </button>
              </div>
            </div>
            {filtered?.length ? (
              <div className="list">
                {filtered.map((r) => (
                  <article key={r.id}>
                    <div className={"miniGate " + (r.locked ? "private" : "")}>
                      <Torii />
                    </div>
                    <div>
                      <h3>{r.title}</h3>
                      <span>
                        {r.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
                        {r.locked ? "Verrouillé" : "Ouvert"} · {labels[r.phase]}
                      </span>
                    </div>
                    <span className="capacity">
                      <UsersRound />
                      {r.count} / {CAP}
                    </span>
                    <button
                      className="lightbtn"
                      disabled={loading || r.count >= CAP}
                      onClick={() => {
                        if (r.locked) {
                          setTarget(r);
                          changeCode("");
                          prompt("join");
                        } else void join(r, "");
                      }}
                    >
                      {r.count >= CAP ? "Complet" : r.locked ? "Saisir le code" : "Rejoindre"}
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>
                  {offline
                    ? "Connexion au dojo en cours…"
                    : !rooms
                      ? "Recherche des salons…"
                      : filter === 1
                        ? "Aucun salon ouvert"
                        : filter === 2
                          ? "Aucun salon verrouillé"
                          : "Aucun salon pour le moment"}
                </h3>
                <button onClick={() => (offline ? refresh() : prompt("create"))}>
                  {offline ? (
                    <>
                      <RefreshCw /> Réessayer
                    </>
                  ) : (
                    <>
                      <Plus />
                      Créer {filter ? "un salon" : "le premier salon"}
                    </>
                  )}
                </button>
              </div>
            )}
            {onPages() && (
              <a className="backArcade" href="../">
                ← Tous les jeux
              </a>
            )}
          </section>
        </main>
      ) : (
        <Arena
          room={room}
          voice={voice}
          share={sharing}
          scoreNotice={<ScoreNotice stats={stats} open={() => prompt("scores")} credit={v.credit} />}
          notify={notify}
          showInvite={() => prompt("invite")}
          quit={() => room.leave()}
        />
      )}

      {pop === "scores" && (
        <Modal title="Palmarès du dojo" close={hide}>
          <Palmares stats={stats} nick={nick} home={!v} />
        </Modal>
      )}
      {pop === "rules" && (
        <Modal title="Règles du jeu" close={hide}>
          <Rules />
          <button className="ink" onClick={hide}>
            Compris
          </button>
        </Modal>
      )}
      {pop === "settings" && (
        <Modal title="Voix et bruitages" close={hide}>
          <div className="previewHost">
            <Presenter voice={voice} phase="welcome" center />
          </div>
          <button className="access" aria-pressed={voice.enabled} onClick={voice.toggle}>
            {voice.enabled ? <Volume2 /> : <VolumeX />}
            <span>Lecture du présentateur</span>
            <span className={"switch " + (voice.enabled ? "on" : "")} />
          </button>
          <label className="field">
            Voix française
            <div className="select">
              <select value={voice.chosen} onChange={(e) => voice.choose(e.target.value)}>
                <option value="">Genzō · voix originale du dojo</option>
                {voice.available.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <ChevronDown />
            </div>
          </label>
          <label className="field">
            Débit · {voice.speed.toLocaleString("fr-FR")} ×
            <input
              type="range"
              min=".8"
              max="1.3"
              step=".05"
              value={voice.speed}
              onChange={(e) => voice.setSpeed(Number(e.target.value))}
            />
          </label>
          {voice.chosen ? (
            <p className="hint">
              Les voix de ton appareil lisent le texte. Choisis Genzō pour retrouver ses rires et ses
              interjections.
            </p>
          ) : (
            <button
              type="button"
              className="access actingToggle"
              aria-label="Rires et réactions"
              aria-pressed={voice.animated}
              onClick={() => voice.setAnimated(!voice.animated)}
            >
              <Drama aria-hidden="true" />
              <span>
                Rires et réactions<small>Apartés et piques sur tes mises</small>
              </span>
              <span className={"switch " + (voice.animated ? "on" : "")} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="access actingToggle"
            aria-label="Bruitages des objets"
            aria-pressed={voice.sounds}
            onClick={voice.toggleSounds}
          >
            <Clapperboard aria-hidden="true" />
            <span>
              Bruitages des objets<small>Clap, tambour, katana et autres gestes</small>
            </span>
            <span aria-hidden="true" className={"switch " + (voice.sounds ? "on" : "")} />
          </button>
          {voice.sounds && (
            <label className="field">
              Volume des bruitages · {voice.volume} %
              <input
                aria-label="Volume des bruitages"
                type="range"
                min="0"
                max="100"
                step="5"
                value={voice.volume}
                onChange={(e) => voice.setVolume(Number(e.target.value))}
              />
            </label>
          )}
          {!v && (
            <div className="samples">
              <button type="button" className="ink" onClick={voice.preview}>
                <Volume2 aria-hidden="true" />
                Écouter un extrait
              </button>
            </div>
          )}
        </Modal>
      )}
      {pop === "profile" && (
        <Modal title="Ton profil" close={hide}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              persist();
              hide();
            }}
          >
            {nickname}
            <button className="ink red">
              <Check />
              Enregistrer
            </button>
          </form>
        </Modal>
      )}
      {pop === "create" && (
        <Modal title="Créer un salon" close={hide}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await open({ action: "create", name: persist(), title: title.trim(), locked })) hide();
            }}
          >
            {nickname}
            <label className="field">
              Nom du salon
              <input
                value={title}
                onChange={(e) => changeTitle(e.target.value)}
                maxLength={36}
                placeholder={"Dojo de " + (draft || nick)}
              />
            </label>
            <div className="choices">
              {["Ouvert", "Verrouillé"].map((s, i) => (
                <button type="button" key={s} onClick={() => lock(!!i)} aria-pressed={locked === !!i}>
                  {i ? <LockKeyhole /> : <LockKeyholeOpen />}
                  {s}
                </button>
              ))}
            </div>
            <p className="hint">
              {locked
                ? "Salon visible à l’accueil. Il faut le code pour entrer."
                : "Les joueurs peuvent entrer depuis l’accueil ou par code."}
            </p>
            <button className="ink red" disabled={loading}>
              <UsersRound />
              Créer le salon
            </button>
          </form>
        </Modal>
      )}
      {pop === "join" && (
        <Modal title={target?.title || "Rejoindre un salon"} close={hide}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === 6) void join(target, code, persist());
            }}
          >
            {nickname}
            <label className="field">Code d’invitation{codeField}</label>
            <button className="ink red" disabled={loading || code.length !== 6}>
              <KeyRound />
              Rejoindre
            </button>
          </form>
        </Modal>
      )}
      {pop === "leave" && (
        <Modal title="Quitter la partie ?" close={hide}>
          <p>
            {v?.solo || v?.people.length === 1
              ? "La partie prendra fin."
              : host
                ? "Un autre joueur deviendra l’hôte."
                : "Ton équipe pourra continuer sans toi."}
          </p>
          <div className="choices">
            <button onClick={hide}>Rester</button>
            <button
              className="red ink"
              onClick={() => {
                hide();
                room.leave();
              }}
            >
              Quitter
            </button>
          </div>
        </Modal>
      )}
      {pop === "invite" && v && (
        <Modal title={v.title} close={hide}>
          {sharing}
        </Modal>
      )}
      {!pop && toast}
      {pop && message && <ToastInside message={message} />}
    </div>
  );
}
function ToastInside({ message }: { message: string }) {
  useEffect(() => {
    const d = document.querySelector("dialog .inner");
    if (!d) return;
    const el = document.createElement("div");
    el.className = "inline-toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    d.appendChild(el);
    return () => {
      el.remove();
    };
  }, [message]);
  return null;
}
