"use client";

import { useEffect, useRef, useState } from "react";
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
  const [speaking, setSpeaking] = useState(false);
  const [calendarHelp, setCalendarHelp] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const previousHug = useRef<string>(undefined);
  const previousMood = useRef<Record<string, MoodLetter>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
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
    else {
      dialogRef.current?.close();
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
      setSpeaking(false);
    }
  }, [modal]);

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
  function speak() {
    if (typeof speechSynthesis === "undefined" || !modal) return;
    if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return; }
    const voice = new SpeechSynthesisUtterance(modal.body);
    voice.lang = "es-EC";
    voice.rate = .88;
    voice.onend = voice.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(voice);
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
        {modal.audio ? <audio controls preload="metadata" src={modal.audio} /> : <button className="read-aloud" onClick={speak}>{speaking ? "Detener lectura" : "Escuchar con la voz del dispositivo"}</button>}
        <p className="sign">Con amor, {settings.authorName}. ♡</p><button className="primary modal-ok" onClick={() => setModal(null)}>Me quedo con este abrazo ♡</button>
      </article>}
    </dialog>
  </>;
}
