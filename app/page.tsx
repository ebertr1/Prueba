"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Calendar, CalendarDay as Day } from "../lib/calendar-types";
import { moodLetters, pickDifferent, shuffle } from "../lib/mood-letters";
import type { Mood, MoodLetter } from "../lib/mood-letters";
import { useLetterNotifications } from "../lib/use-letter-notifications";
import { defaultSiteSettings } from "../lib/site-settings";
import { downloadReminders, getCalendar } from "../lib/site-client";

const formatDate = (ms: number) => new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil", day: "numeric", month: "short",
}).format(ms).replace(".", "");
const formatWeekday = (ms: number) => new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil", weekday: "long",
}).format(ms);
const hugs = [
  "Ven acá, amorcito. Te mando un abrazo de oso perezoso, de esos que no te quieren soltar.",
  "Si pudiera aparecer a tu lado ahora mismo, lo primero que haría sería darte un beso en la frente.",
  "Te extraño, mi mujercita linda. Cierra los ojitos un momentito: imagina que estoy abrazándote.",
  "Hoy, mañana y en todos estos días, quiero que recuerdes lo mucho que te amo.",
  "Que Dios te cuide, mi amor. Aquí tienes un abrazo enorme para que lo guardes hasta que vuelva.",
  "No importa cuántos kilómetros nos separen hoy. Tengo muchas ganas de verte y de tenerte cerquita.",
  "Un besote para tu frente, otro para tu nariz y un abrazo grandote para ti. ♡",
  "Respira despacito, mi vida. Este abrazo es de los lentos, de los que se quedan un ratito más.",
  "Si hoy fue un día pesado, recuéstate en mis brazos un momento. Yo me encargo de apretarte fuerte.",
  "Te abrazo cerquita de tu corazón, para que sientas lo mucho que te quiero aunque esté lejos.",
  "Imagina que te envuelvo en una cobijita y te doy un abrazo tibiecito. Así de cerquita te quiero tener.",
  "Eres mi personita favorita, mi amor. Ven, te doy el abrazo más grande que tengo guardado.",
  "Cada vez que me haces falta, cierro los ojos y te abrazo con todas mis fuerzas. Ahora te toca a ti recibirlo.",
  "Un abrazo apretadito para mi mujercita linda, con besitos en la mejilla y muchas ganas de verte.",
  "Ojalá pudiera abrazarte ahora mismo, acurrucarte conmigo y no soltarte hasta que se te pase todo.",
  "Hoy te mando un abrazo de esos que dicen sin palabras: aquí estoy, te quiero y no estás sola.",
  "Amorcito, acércate al teléfono: te estoy dando un abrazo gigante que cruza toda la distancia.",
  "Guárdame este abrazo en el bolsillo y sácalo cuando necesites recordar cuánto te amo.",
  "Te abrazo fuerte, fuerte, mi amor. Ojalá sientas mis brazos alrededor tuyo y todo mi cariño.",
  "Si pudiera pedir un deseo, pediría estar contigo ahora mismo, dándote un abrazo largo y un beso en la frente.",
  "Para ti, mi niña linda: un abrazo suavecito, de esos que acomodan el alma y hacen suspirar tranquila.",
  "No tienes que poder con todo hoy. Ven, apóyate en mí y déjame abrazarte un rato.",
  "Te mando un abrazo calientito y un montón de besitos. Ojalá te saque una sonrisita, mi vida.",
  "Piensa en mí abrazándote fuerte y meciéndote despacito. Así te quiero cuidar siempre, amorcito.",
  "Aunque hoy no pueda estar ahí en persona, mis brazos te encuentran. Recibe este abrazo enorme.",
  "Eres lo más bonito que me pasa, mi amor. Te abrazo como si nunca te quisiera soltar.",
  "Un abrazo para tus días bonitos y otro más grande para los que no lo son tanto. Yo siempre estoy contigo.",
  "Cierra los ojos, respira hondo y siente este abrazo mío. Te quiero hoy, mañana y siempre.",
  "Mi lugar favorito en el mundo sería entre tus brazos. Mientras tanto, te presto los míos.",
  "Te dejo un abrazo de buenas noches o de buenos días, el que necesites. Con todo mi amor, tuyo siempre.",
];

type LetterModal = {
  title: string; body: string; gesture?: string; audio?: string | null;
  photo?: string | null; song?: Day["song"]; label?: string;
};

function remaining(ms: number) {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const rest = minutes % 60;
  if (!minutes) return "La cartita está llegando…";
  return "Faltan " + [days ? `${days} ${days === 1 ? "día" : "días"}` : "", hours ? `${hours} h` : "", rest ? `${rest} min` : ""].filter(Boolean).join(" y ");
}

function Bell() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4M12 2V1" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Home() {
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [opened, setOpened] = useState<number[]>([]);
  const [modal, setModal] = useState<LetterModal | null>(null);
  const [moods, setMoods] = useState(moodLetters.slice(0, 4));
  const [hugging, setHugging] = useState(false);
  const [calendarHelp, setCalendarHelp] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const previousHug = useRef<string>(undefined);
  const previousMood = useRef<Record<string, MoodLetter>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hugCloseRef = useRef<HTMLButtonElement>(null);
  const clock = useRef<{ server: number; local: number } | null>(null);
  const handledLink = useRef(false);
  const moodVersion = useRef("");
  const notifications = useLetterNotifications(calendar, opened);
  const settings = calendar?.settings ?? defaultSiteSettings;
  const allMoods = calendar?.moods ?? moodLetters;

  useEffect(() => {
    let alive = true;
    let releaseTimer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    setMoods(shuffle(moodLetters).slice(0, 4));
    async function refresh() {
      try {
        const data = await getCalendar(controller.signal);
        if (!alive) return;
        clock.current = { server: data.now, local: performance.now() };
        setNow(data.now);
        setCalendar(data);
        const pool = data.moods ?? moodLetters;
        const version = JSON.stringify(pool);
        if (version !== moodVersion.current) { moodVersion.current = version; setMoods(shuffle(pool).slice(0, 4)); }
        setError(false);
        clearTimeout(releaseTimer);
        const next = data.days.find(day => !day.unlocked);
        if (next) releaseTimer = setTimeout(refresh, Math.min(2_147_483_647, Math.max(250, next.release - data.now + 100)));
      } catch { if (alive) setError(true); }
    }
    void refresh();
    const tick = setInterval(() => {
      if (clock.current) setNow(clock.current.server + performance.now() - clock.current.local);
    }, 1000);
    const sync = setInterval(refresh, 15000);
    const onFocus = () => { void refresh(); };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    try {
      const saved = JSON.parse(localStorage.getItem("cerquita-letters") || "[]");
      if (Array.isArray(saved)) setOpened(saved.filter((id: unknown) => Number.isInteger(id)));
    } catch {}
    const syncOpened = (event: StorageEvent) => {
      if (event.key !== "cerquita-letters") return;
      try { const saved = JSON.parse(event.newValue || "[]"); if (Array.isArray(saved)) setOpened(saved.filter((id: unknown) => Number.isInteger(id))); } catch {}
    };
    window.addEventListener("storage", syncOpened);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(tick);
      clearInterval(sync);
      clearTimeout(releaseTimer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", syncOpened);
    };
  }, []);

  useEffect(() => {
    if (modal) { if (!dialogRef.current?.open) dialogRef.current?.showModal(); }
    else dialogRef.current?.close();
  }, [modal]);

  useEffect(() => {
    if (!hugging) return;
    hugCloseRef.current?.focus();
    const timer = setTimeout(() => setHugging(false), 6500);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setHugging(false); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(timer); window.removeEventListener("keydown", onKey); };
  }, [hugging]);

  function openDay(day: Day) {
    if (!day.unlocked || !day.body) return;
    setModal({ title: day.title || "Para ti", body: day.body, gesture: day.gesture, audio: day.audio,
      photo: day.photo, song: day.song, label: "Carta del " + formatDate(day.release) });
    setOpened(current => {
      const next = [...new Set([...current, day.id])];
      try { localStorage.setItem("cerquita-letters", JSON.stringify(next)); } catch {}
      return next;
    });
  }

  useEffect(() => {
    if (!calendar || handledLink.current) return;
    const address = new URL(window.location.href);
    const id = Number(address.searchParams.get("carta"));
    if (!id) return;
    const day = calendar.days.find(day => day.id === id && day.unlocked);
    if (!day) return;
    handledLink.current = true;
    openDay(day);
    address.searchParams.delete("carta");
    window.history.replaceState(null, "", address);
  }, [calendar]);

  const next = calendar?.days.find(day => !day.unlocked);
  const unlocked = calendar?.days.filter(day => day.unlocked) || [];
  const latest = unlocked[unlocked.length - 1];
  const unread = unlocked.filter(day => !opened.includes(day.id));
  const newLetter = unread[unread.length - 1];
  const featured = newLetter || latest;
  const memories = unlocked.filter(day => day.photo || day.song || day.audio);

  useEffect(() => {
    document.title = newLetter ? `Una cartita te espera ♡ · ${settings.siteTitle}` : `${settings.siteTitle} · Para ${settings.recipientName}`;
  }, [newLetter?.id, settings.siteTitle, settings.recipientName]);

  function openHug() {
    const body = pickDifferent(hugs, previousHug.current);
    previousHug.current = body;
    setModal({ title: "Ven, te abrazo", body, label: "Siempre que lo necesites" });
  }
  function openMood(mood: Mood) {
    const letter = pickDifferent(mood.letters, previousMood.current[mood.id]);
    previousMood.current[mood.id] = letter;
    setModal({ ...letter, label: mood.title });
  }
  function keepHug() {
    setModal(null);
    setHugging(true);
  }

  return <>
    <header className="header home-header">
      <a href="#inicio" className="brand"><span className="brandmark">♡</span> {settings.siteTitle}</a>
      <span className="header-dedication">de mí, para ti</span>
    </header>
    <main className="home-main">
      <section id="inicio" className="welcome">
        <p className="eyebrow">NUESTRO PEQUEÑO RINCÓN</p>
        <h1>{settings.headingFirst}<br /><em>{settings.headingSecond}</em></h1>
        <p className="welcome-description">{settings.description}</p>
      </section>

      {error && <p className="notice" role="status">No pudimos actualizar las cartitas. Lo intentaremos de nuevo en unos segundos.</p>}
      {newLetter && <div className="arrival-note" role="status"><span className="arrival-dot" />Tienes una cartita nueva esperándote.<button onClick={() => openDay(newLetter)}>Abrir ♡</button></div>}

      <section id="cartas" className={"daily-letter" + (featured ? " is-ready" : "")} aria-labelledby="daily-heading">
        <span className="paper-corner" aria-hidden="true">♡</span>
        <p className="eyebrow">UN PEDACITO DE MI CORAZÓN</p>
        <div className="small-envelope" aria-hidden="true"><span>♡</span></div>
        <h2 id="daily-heading">{featured ? (newLetter ? "Tengo algo para ti." : "Un abrazo para volver a leer.") : "Estoy preparando tu próxima sonrisa."}</h2>
        {featured ? <>
          <p className="daily-date">Tu cartita del {formatDate(featured.release)}</p>
          <button className="primary daily-open" onClick={() => openDay(featured)}>{newLetter ? "Abrir mi cartita" : "Volver a leer mi cartita"}<span aria-hidden="true">♡</span></button>
        </> : next ? <>
          <p className="daily-date"><span className="capitalize">{formatWeekday(next.release)}</span>, {formatDate(next.release)}</p>
          <p className="gentle-countdown">{now === null ? "Un poquito de paciencia, amor…" : remaining(next.release - now)}</p>
          <span className="waiting-pill">Guardadita hasta ese momento</span>
        </> : <p className="daily-date">{calendar ? "Todas nuestras cartitas están aquí, para ti." : "Buscando tu cartita…"}</p>}
        <p className="sign">Con todo mi amor, {settings.authorName}.</p>
      </section>

      {next && <section className="reminder-card" aria-labelledby="reminder-heading">
        <div className="reminder-heading"><span className="bell-icon"><Bell /></span><div><h2 id="reminder-heading">Que no se te pase una cartita.</h2><p>La próxima: <span className="capitalize">{formatWeekday(next.release)}</span>, {formatDate(next.release)}</p>{featured && now !== null && <p>{remaining(next.release - now)}</p>}</div></div>
        <div className="reminder-actions">
          <button className="secondary" disabled={downloading} onClick={async () => { setDownloading(true); setDownloadError(""); try { await downloadReminders(); setCalendarHelp(true); } catch { setDownloadError("No se pudieron descargar los recordatorios. Inténtalo de nuevo."); } finally { setDownloading(false); } }}>{downloading ? "Preparando…" : "Guardar recordatorios"}</button>
          {notifications.available && <button className={"notification-toggle" + (notifications.enabled ? " enabled" : "")} aria-pressed={notifications.enabled} title={notifications.enabled ? "Desactivar los avisos de esta web" : "Activar avisos mientras la web esté abierta"} disabled={notifications.busy} onClick={() => void notifications.toggle()}>{notifications.busy ? "Activando…" : notifications.enabled ? "✓ Avisos aquí activados" : "Activar avisos aquí"}</button>}
        </div>
        <p className="reminder-hint">Guarda los días en tu calendario y activa sus avisos. El momento de abrir cada carta sigue siendo una sorpresa.</p>
        {notifications.available && <p className="browser-hint">Los avisos de esta web funcionan mientras la página esté abierta.</p>}
        {notifications.message && <p className="reminder-feedback" role="status">{notifications.message}</p>}
        {downloadError && <p className="reminder-feedback" role="alert">{downloadError}</p>}
        {calendarHelp && <div className="calendar-help" role="status"><strong>Un pasito más, amor ♡</strong><p>Abre el archivo descargado, impórtalo en tu calendario y activa sus avisos. Solo verás los días: entra aquí para saber cuánto falta. El aviso de la web llegará cuando la carta esté lista.</p><button className="text-button" onClick={() => setCalendarHelp(false)}>Entendido</button></div>}
      </section>}

      <details className="keepsake-drawer letter-archive">
        <summary><span className="drawer-icon" aria-hidden="true">✉</span><span>Nuestras cartitas<small>Las que ya abriste se quedan contigo.</small></span><span className="drawer-count">{unlocked.length} / {calendar?.days.length ?? 15}</span><span className="drawer-chevron" aria-hidden="true">⌄</span></summary>
        <div className="drawer-content">
          <p className="archive-note">21 dic. – 4 ene. · Una cartita cada día, guardadita hasta su momento. Aquí puedes ver cuánto falta para cada una.</p>
          <div className="calendar">{(calendar?.days || []).map(day => <button key={day.id} className={"day " + (day.unlocked ? "unlocked" : "locked") + (opened.includes(day.id) ? " read" : "")} disabled={!day.unlocked} onClick={() => openDay(day)} aria-label={formatDate(day.release) + (day.unlocked ? ": " + day.title : ": " + (now === null ? "Aún guardadita" : remaining(day.release - now)))}>
            <span className="day-date">{formatDate(day.release)}</span>
            <span className="day-symbol" aria-hidden="true">{day.unlocked ? "♡" : "✉"}</span>
            <strong>{day.unlocked ? day.title : "Para ti"}</strong>
            <span className="day-state">{day.unlocked ? (opened.includes(day.id) ? "Volver a leer" : "Lista para abrir") : now === null ? "Aún guardadita" : remaining(day.release - now)}</span>
          </button>)}</div>
        </div>
      </details>

      <section className="feelings" aria-labelledby="feelings-heading">
        <div className="section-title"><p className="eyebrow">NO HACE FALTA ESPERAR</p><h2 id="feelings-heading">Ábreme cuando…</h2><p>Hay un poquito de amor para cada momento.</p></div>
        <div className="moods">{moods.map(mood => <button key={mood.id} onClick={() => openMood(mood)}><span className="mood-icon" aria-hidden="true">{mood.icon}</span><span><strong>{mood.title}</strong><small>Una cartita para ti ↗</small></span></button>)}</div>
        <button className="shuffle-moods" onClick={() => { const other = allMoods.filter(mood => !moods.some(current => current.id === mood.id)); setMoods(shuffle(other).slice(0, 4)); }}>Otras cartitas para ti <span aria-hidden="true">↻</span></button>
      </section>

      <details className="keepsake-drawer memory-drawer" id="recuerdos">
        <summary><span className="drawer-icon" aria-hidden="true">♫</span><span>Lo bonito de nosotros<small>Fotos, canciones y mi voz para acompañarte.</small></span><span className="drawer-chevron" aria-hidden="true">⌄</span></summary>
        <div className="drawer-content">
          {memories.length ? <div className="media-grid">{memories.map(day => <article className="media-card" key={day.id}>
            {day.photo && <img src={day.photo} alt={day.title || "Un recuerdo nuestro"} loading="lazy" />}
            <p className="media-date">{formatDate(day.release)}</p><h3>{day.title}</h3>
            {day.song && <a className="song-link" href={day.song.url} target="_blank" rel="noreferrer">♫ {day.song.title}</a>}
            {day.audio && <audio controls preload="none" src={day.audio} />}
          </article>)}</div> : <p className="memory-empty">Nuestros recuerdos irán llegando con las cartitas. Aquí se quedan para cuando quieras volver. ♡</p>}
        </div>
      </details>

      <button className="hug-button" onClick={openHug}><span aria-hidden="true">♡</span> Necesito un abrazo tuyo</button>
      <footer><p>Desde el {new Intl.DateTimeFormat("es-EC", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(Date.parse(settings.anniversary + "T00:00:00Z"))},<br /><span>{settings.footerText}</span></p></footer>
    </main>

    <dialog ref={dialogRef} onCancel={() => setModal(null)} onClick={event => { if (event.target === dialogRef.current) setModal(null); }}>
      {modal && <article className="modal-content">
        <button className="close" aria-label="Cerrar cartita" onClick={() => setModal(null)}>×</button>
        <div className="modal-heart" aria-hidden="true">♡</div><p className="eyebrow">{modal.label}</p><h2>{modal.title}</h2>
        <p className="letter-body">{modal.body}</p>
        {modal.gesture && <p className="gesture">{modal.gesture}</p>}
        {modal.photo && <img className="modal-photo" src={modal.photo} alt="Un recuerdo nuestro" />}
        {modal.song && <a className="song-link" href={modal.song.url} target="_blank" rel="noreferrer">♫ {modal.song.title}</a>}
        {modal.audio && <audio controls preload="metadata" src={modal.audio} />}
        <p className="sign">Con amor, {settings.authorName}. ♡</p><button className="primary modal-ok" onClick={keepHug}>Me quedo con este abrazo ♡</button>
      </article>}
    </dialog>

    {hugging && <div className="hug-overlay" role="dialog" aria-modal="true" aria-labelledby="hug-title" onClick={() => setHugging(false)}>
      <div className="hug-hearts" aria-hidden="true">
        {["♡", "♥", "♡", "♡", "♥", "♡", "♡"].map((heart, index) => <span key={index} style={{ "--i": index } as CSSProperties}>{heart}</span>)}
      </div>
      <div className="hug-card" onClick={event => event.stopPropagation()}>
        <svg className="hug-art" viewBox="0 0 320 250" role="img" aria-label="Dos personas dándose un abrazo muy fuerte">
          <ellipse className="hug-shadow" cx="160" cy="232" rx="88" ry="9" />
          <g className="hug-people">
            <g className="hug-squeeze">
              <path d="M196 66 C228 62 242 92 236 128 C232 152 235 172 226 184 L166 184 C160 160 162 132 168 110 C172 86 180 70 196 66 Z" fill="#4f342f" />
              <path d="M170 140 C172 128 182 122 198 122 C216 122 228 130 230 144 L238 224 C220 233 178 233 160 224 Z" fill="#f3c9c7" />
              <path d="M92 152 C92 136 106 126 124 126 C142 126 154 136 154 152 L158 224 C140 233 98 233 84 224 Z" fill="#9b5868" />
              <rect x="114" y="108" width="20" height="22" rx="9" fill="#efb99f" />
              <circle cx="123" cy="88" r="29" fill="#f6cdb6" />
              <path d="M94 86 C92 60 110 50 128 52 C148 53 156 70 152 90 C146 78 138 74 126 74 C112 74 102 78 94 86 Z" fill="#3f2b28" />
              <circle cx="152" cy="92" r="6" fill="#efb99f" />
              <path d="M108 89 q5 5 10 0 M124 89 q5 5 10 0" stroke="#5b3a35" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M115 100 q8 7 16 0" stroke="#5b3a35" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <ellipse cx="104" cy="99" rx="6" ry="4" fill="#ec9c98" opacity=".55" />
              <ellipse cx="142" cy="99" rx="6" ry="4" fill="#ec9c98" opacity=".55" />
              <rect x="190" y="116" width="18" height="20" rx="8" fill="#efb99f" />
              <circle cx="199" cy="98" r="27" fill="#f8d2bd" />
              <path d="M172 98 C170 70 186 62 202 63 C222 64 232 82 226 104 C222 90 214 84 202 82 C190 86 180 88 172 98 Z" fill="#5a3a34" />
              <path d="M224 96 C232 104 234 126 230 146 C226 136 222 122 220 108 Z" fill="#5a3a34" />
              <path d="M186 99 q5 5 10 0 M203 99 q5 5 10 0" stroke="#5b3a35" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M193 110 q7 6 14 0" stroke="#5b3a35" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <ellipse cx="182" cy="109" rx="5.5" ry="3.6" fill="#f0969c" opacity=".55" />
              <ellipse cx="217" cy="109" rx="5.5" ry="3.6" fill="#f0969c" opacity=".55" />
              <g className="hug-arm hug-arm-him">
                <path d="M146 148 C166 164 196 168 224 158" stroke="#874857" strokeWidth="15" fill="none" strokeLinecap="round" />
                <circle cx="229" cy="156" r="8" fill="#f8d2bd" />
              </g>
              <g className="hug-arm hug-arm-her">
                <path d="M180 156 C158 168 120 168 92 156" stroke="#e8a5ac" strokeWidth="14" fill="none" strokeLinecap="round" />
                <circle cx="88" cy="154" r="7.5" fill="#f6cdb6" />
              </g>
            </g>
          </g>
        </svg>
        <p className="eyebrow">ABRAZO GUARDADITO</p>
        <h2 id="hug-title">Te abrazo fuerte, fuerte</h2>
        <p className="hug-caption">Ciérralo cerquita de tu corazón y sácalo cuando me extrañes. ♡</p>
        <button ref={hugCloseRef} className="secondary hug-close" onClick={() => setHugging(false)}>Soltar despacito</button>
      </div>
    </div>}
  </>;
}
