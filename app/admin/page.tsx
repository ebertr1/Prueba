"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminSnapshot, Letter } from "../../lib/calendar-types";
import type { Mood, MoodLetter } from "../../lib/mood-letters";
import { defaultSiteSettings } from "../../lib/site-settings";
import type { SiteSettings } from "../../lib/site-settings";
import { adminSignIn, adminSignOut, getAdminAuth, getAdminSnapshot, previewMedia, saveAdmin, usesSupabase } from "../../lib/site-client";
import { sitePath } from "../../lib/site-path";
import { useAudioRecorder } from "../../lib/use-audio-recorder";

const date = (ms: number) => new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", weekday: "short", day: "numeric", month: "short" }).format(ms);
const time = (ms: number) => new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
const recordingTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
type Draft = { title: string; body: string; gesture: string; songTitle: string; songUrl: string; releaseTime: string; photo: File | null; audio: File | null; removePhoto: boolean; removeAudio: boolean };
const draftFor = (letter: Letter): Draft => ({ title: letter.title, body: letter.body, gesture: letter.gesture, songTitle: letter.song?.title ?? "", songUrl: letter.song?.url ?? "", releaseTime: time(letter.release), photo: null, audio: null, removePhoto: false, removeAudio: false });
type Section = "letters" | "moods" | "settings";
const settingFields: { key: keyof SiteSettings; label: string; max: number; multiline?: boolean; type?: string }[] = [
  { key: "siteTitle", label: "Nombre de la página", max: 80 },
  { key: "recipientName", label: "Cómo quieres llamarla", max: 80 },
  { key: "authorName", label: "Tu nombre para la firma", max: 80 },
  { key: "headingFirst", label: "Primera línea de la portada", max: 80 },
  { key: "headingSecond", label: "Segunda línea de la portada", max: 80 },
  { key: "description", label: "El mensajito de bienvenida", max: 500, multiline: true },
  { key: "footerText", label: "La frase al pie de la página", max: 160 },
  { key: "anniversary", label: "La fecha en que comenzó lo suyo", max: 10, type: "date" },
];

export default function Admin() {
  const [status, setStatus] = useState<"loading" | "locked" | "ready">("loading");
  const [configured, setConfigured] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [section, setSection] = useState<Section>("letters");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [moods, setMoods] = useState<Mood[]>([]);
  const [moodsDirty, setMoodsDirty] = useState(false);
  const [moodId, setMoodId] = useState("despertar");
  const [editorTab, setEditorTab] = useState<"edit" | "preview">("edit");
  const [filter, setFilter] = useState<"all" | "pending" | "available">("all");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const selected = snapshot?.letters.find(letter => letter.id === selectedId);
  const selectedMood = moods.find(mood => mood.id === moodId);
  const hasChanges = dirty || settingsDirty || moodsDirty;
  const recorder = useAudioRecorder(file => upload("audio", file));

  function initialize(data: AdminSnapshot) {
    setSnapshot(data); setSettings(data.settings); setMoods(data.moods);
    setDirty(false); setSettingsDirty(false); setMoodsDirty(false); setStatus("ready");
  }
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const auth = await getAdminAuth();
        if (!alive) return;
        setConfigured(auth.configured);
        if (!auth.authenticated) { setStatus("locked"); return; }
        const data = await getAdminSnapshot();
        if (alive) initialize(data);
      } catch (cause) { if (alive) { setStatus("locked"); setError(cause instanceof Error ? cause.message : "No se pudo conectar."); } }
    })();
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!hasChanges) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [hasChanges]);
  useEffect(() => {
    recorder.reset();
    // Al cambiar de cartita se descarta cualquier grabación en curso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);
  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    setPhotoPreview(null); setAudioPreview(null); setPreviewError("");
    async function preview(kind: "photo" | "audio") {
      const file = draft?.[kind];
      const removed = kind === "photo" ? draft?.removePhoto : draft?.removeAudio;
      if (removed || (!file && !selected?.[kind])) return;
      try {
        const blob = file ?? await previewMedia(selected![kind]!, controller.signal);
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob); urls.push(url);
        (kind === "photo" ? setPhotoPreview : setAudioPreview)(url);
      } catch { if (!controller.signal.aborted) setPreviewError("No se pudo cargar un archivo. Puedes volver a subirlo."); }
    }
    void preview("photo"); void preview("audio");
    return () => { controller.abort(); urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [selected?.id, selected?.photo, selected?.audio, draft?.photo, draft?.audio, draft?.removePhoto, draft?.removeAudio]);

  async function signIn(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await adminSignIn(email.trim(), password); initialize(await getAdminSnapshot()); setPassword(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo iniciar sesión."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    if (hasChanges && !window.confirm("Tienes cambios sin guardar. ¿Quieres salir y descartarlos?")) return;
    setBusy(true); setError("");
    try {
      await adminSignOut(); setStatus("locked"); setSnapshot(null); setSelectedId(null); setDraft(null);
      setMoods([]); setSettings(defaultSiteSettings); setDirty(false); setSettingsDirty(false); setMoodsDirty(false);
      setPhotoPreview(null); setAudioPreview(null); setPassword(""); setMessage("");
    } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  }
  function choose(letter: Letter) {
    if (busy || (dirty && !window.confirm("Tienes cambios sin guardar en esta carta. ¿Quieres descartarlos?"))) return;
    setSelectedId(letter.id); setDraft(draftFor(letter)); setDirty(false); setEditorTab("edit");
    setMessage(""); setError(""); formRef.current?.reset();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft(current => current ? { ...current, [field]: value } : current); setDirty(true); setMessage(""); setError("");
  }
  async function perform(form: FormData, success: string) {
    setBusy(true); setError(""); setMessage("");
    try { const data = await saveAdmin(form); setSnapshot(data); setMessage(success); return data; }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron guardar los cambios."); return null; }
    finally { setBusy(false); }
  }
  async function saveLetter(event: React.FormEvent) {
    event.preventDefault(); if (!draft || !selected) return;
    const form = new FormData(); form.set("id", String(selected.id));
    for (const field of ["title", "body", "gesture", "songTitle", "songUrl", "releaseTime"] as const) form.set(field, draft[field]);
    if (draft.photo) form.set("photo", draft.photo); if (draft.audio) form.set("audio", draft.audio);
    form.set("remove-photo", String(draft.removePhoto)); form.set("remove-audio", String(draft.removeAudio));
    const data = await perform(form, "Cartita guardada. Ella la verá cuando llegue su momento. ♡");
    if (data) { recorder.reset(); setDraft(draftFor(data.letters.find(letter => letter.id === selected.id)!)); setDirty(false); formRef.current?.reset(); }
    else setEditorTab("edit");
  }
  async function saveContent(event: React.FormEvent, action: "settings" | "moods") {
    event.preventDefault(); const form = new FormData(); form.set("action", action); form.set("value", JSON.stringify(action === "settings" ? settings : moods));
    const data = await perform(form, action === "settings" ? "Su página ya tiene tus cambios. ♡" : "Mensajitos guardados. Se seguirán eligiendo al azar. ♡");
    if (data) { if (action === "settings") { setSettings(data.settings); setSettingsDirty(false); } else { setMoods(data.moods); setMoodsDirty(false); } }
  }
  async function randomize() {
    if (dirty) { setError("Guarda la carta antes de sortear horarios."); return; }
    const form = new FormData(); form.set("action", "randomize");
    const data = await perform(form, "Nuevos horarios guardados para las cartas pendientes; ella solo ve el día y cuánto falta.");
    if (data && selectedId) setDraft(draftFor(data.letters.find(letter => letter.id === selectedId)!));
  }
  function updateMood(index: number, field: keyof MoodLetter, value: string) {
    setMoods(current => current.map(mood => mood.id !== moodId ? mood : { ...mood, letters: mood.letters.map((letter, i) => i === index ? { ...letter, [field]: value } : letter) }));
    setMoodsDirty(true); setMessage(""); setError("");
  }
  function upload(kind: "photo" | "audio", file: File | null) {
    if (file && file.size > (kind === "photo" ? 10 : 30) * 1024 * 1024) { setError(kind === "photo" ? "La foto admite hasta 10 MB." : "El audio admite hasta 30 MB."); return; }
    change(kind, file); change(kind === "photo" ? "removePhoto" : "removeAudio", false);
  }
  const available = snapshot?.letters.filter(letter => letter.release <= snapshot.now).length ?? 0;
  const listed = snapshot?.letters.filter(letter => filter === "all" || (filter === "available" ? letter.release <= snapshot.now : letter.release > snapshot.now)) ?? [];
  const currentDirty = section === "settings" ? settingsDirty : section === "moods" ? moodsDirty : dirty;
  const activeForm = section === "settings" ? "settings-form" : section === "moods" ? "moods-form" : selected ? "letter-form" : null;

  return <div className="admin-shell">
    <header className="header admin-header"><a className="brand" href={sitePath("/admin/")}><span className="brandmark">♡</span> Tu rincón privado</a>{status === "ready" && <button className="admin-logout" disabled={busy} onClick={signOut}>Salir ↗</button>}</header>
    <main className="admin-main">
      {status === "loading" && <p className="notice" role="status">Abriendo tu rincón…</p>}
      {status === "locked" && <section className="admin-login-card">
        <p className="eyebrow">SOLO PARA TI</p><h1>Prepara algo bonito.</h1><p>Entra para cuidar cada detalle de sus sorpresas, desde tu celular.</p>
        {!configured && <p className="admin-setup-note">Falta activar el acceso. En un servidor local, configura LOVE_ADMIN_PASSWORD. Para GitHub Pages, completa la conexión de Supabase indicada en la guía del proyecto.</p>}
        <form onSubmit={signIn}>
          {usesSupabase && <><label htmlFor="admin-email">Tu correo de administrador</label><input id="admin-email" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="username" required /></>}
          <label htmlFor="admin-password">Contraseña</label><input id="admin-password" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required disabled={busy || !configured} />
          {error && <p className="editor-error" role="alert">{error}</p>}
          <button className="primary" disabled={busy || !configured}>{busy ? "Entrando…" : "Entrar a mi panel"}</button>
        </form><a className="admin-girl-link" href={sitePath("/")}>Ver su página ↗</a>
      </section>}
      {status === "ready" && snapshot && <>
        <div className="admin-intro"><p className="eyebrow">UN POQUITO DE AMOR, CADA DÍA</p><h1>Hola, {settings.authorName}.</h1><p>Aquí preparas las sorpresas. Ella solo tiene que disfrutarlas.</p></div>
        <nav className="admin-nav" aria-label="Administración">{([["letters", "✉", "Cartitas"], ["moods", "♡", "Mensajitos"], ["settings", "✧", "Mi página"]] as const).map(([value, icon, label]) => <button key={value} className={section === value ? "selected" : ""} aria-current={section === value ? "page" : undefined} disabled={busy} onClick={() => { setSection(value); setError(""); setMessage(""); }}><span aria-hidden="true">{icon}</span>{label}{(value === "letters" ? dirty : value === "moods" ? moodsDirty : settingsDirty) && <i aria-label="Cambios sin guardar" />}</button>)}</nav>
        <div className="admin-notices" aria-live="polite">{message && <p className="editor-success" role="status">{message}</p>}{error && <p className="editor-error" role="alert">{error}</p>}</div>
        {section === "letters" && <>
          {!selected || !draft ? <>
            <div className="admin-overview"><div><strong>{snapshot.letters.length}</strong><span>cartitas preparadas</span></div><div><strong>{available}</strong><span>ya disponibles</span></div><div><strong>{snapshot.letters.filter(letter => letter.photo || letter.audio || letter.song).length}</strong><span>con recuerdos</span></div></div>
            <div className="admin-list-heading"><div><h2>Un detalle para cada día</h2><p>Toca una carta para editarla. Solo tú ves sus horas.</p></div><button className="secondary" onClick={randomize} disabled={busy || !snapshot.letters.some(letter => letter.id !== 1 && letter.release > snapshot.now)}>Sortear horas ↻</button></div>
            <div className="admin-filters" aria-label="Filtrar cartas">{([["all", "Todas"], ["pending", "Pendientes"], ["available", "Disponibles"]] as const).map(([value, label]) => <button key={value} aria-pressed={filter === value} className={filter === value ? "selected" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
            <div className="admin-letter-grid">{listed.map(letter => <button className="admin-letter-tile" key={letter.id} disabled={busy} onClick={() => choose(letter)}><span className="admin-tile-top"><span>DÍA {letter.id}</span><span className={letter.release <= snapshot.now ? "available" : ""}>{letter.release <= snapshot.now ? "Disponible" : "Programada"}</span></span><span className="admin-tile-symbol" aria-hidden="true">{letter.symbol}</span><strong>{letter.title}</strong><span className="admin-tile-date">{date(letter.release)} · {time(letter.release)}</span><span className="admin-tile-media">{letter.photo ? "Foto ✓" : "Sin foto"} · {letter.song ? "Canción ✓" : "Sin canción"} · {letter.audio ? "Audio ✓" : "Sin audio"}</span><span className="admin-tile-edit">Editar carta ↗</span></button>)}</div>
            {!listed.length && <p className="notice">Todavía no hay cartas en esta categoría.</p>}
          </> : <>
            <div className="admin-editor-heading"><button className="text-button" disabled={busy} onClick={() => { if (!dirty || window.confirm("¿Descartar los cambios de esta carta y volver al calendario?")) { setSelectedId(null); setDraft(null); setDirty(false); } }}>← Todas mis cartitas</button><label htmlFor="day-select">Elegir otro día<select id="day-select" value={selected.id} disabled={busy} onChange={event => choose(snapshot.letters.find(letter => letter.id === Number(event.target.value))!)}>{snapshot.letters.map(letter => <option key={letter.id} value={letter.id}>Día {letter.id} · {date(letter.release)}</option>)}</select></label></div>
            <div className="admin-editor-tabs" aria-label="Vista de la carta"><button aria-pressed={editorTab === "edit"} onClick={() => setEditorTab("edit")}>Editar carta</button><button aria-pressed={editorTab === "preview"} onClick={() => setEditorTab("preview")}>Ver cómo queda ♡</button></div>
            <div className={"admin-editor-layout tab-" + editorTab}>
              <form id="letter-form" ref={formRef} className="admin-form admin-letter-form" onSubmit={saveLetter} noValidate>
                <fieldset disabled={busy}>
                  <div className="admin-schedule"><span className="eyebrow">{date(selected.release)} · ECUADOR</span><label htmlFor="release-time">Hora de apertura</label><input id="release-time" type="time" value={draft.releaseTime} onChange={event => change("releaseTime", event.target.value)} /><small>Puedes elegir cualquier hora de ese día (00:00 a 23:59), incluso para el primer día o una cartita ya disponible. Si la cambias, se abrirá a la nueva hora. Ella solo verá el día y cuánto falta.</small></div>
                  <label htmlFor="letter-title">El título de su cartita</label><input id="letter-title" maxLength={120} value={draft.title} onChange={event => change("title", event.target.value)} required />
                  <label htmlFor="letter-body">Lo que quieres decirle</label><textarea id="letter-body" rows={10} maxLength={12000} value={draft.body} onChange={event => change("body", event.target.value)} required />
                  <label htmlFor="letter-gesture">Un detallito para ese día <span>(opcional)</span></label><textarea id="letter-gesture" rows={2} maxLength={500} value={draft.gesture} onChange={event => change("gesture", event.target.value)} />
                  <div className="admin-field-group"><label htmlFor="letter-photo">Una foto de ustedes</label><small>JPG, PNG o WebP · Hasta 10 MB</small><input key={`photo-${selected.id}`} id="letter-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => upload("photo", event.target.files?.[0] ?? null)} />{draft.photo && <p className="admin-file-name">{draft.photo.name}</p>}{(selected.photo || draft.photo) && !draft.removePhoto && <button type="button" className="text-button" onClick={() => { change("photo", null); change("removePhoto", true); const input = document.getElementById("letter-photo") as HTMLInputElement; if (input) input.value = ""; }}>Quitar foto</button>}{draft.removePhoto && <small>Se quitará al guardar.</small>}</div>
                  <div className="admin-field-group"><label htmlFor="song-title">Una canción para dedicarle</label><input id="song-title" placeholder="Nombre de la canción" maxLength={200} value={draft.songTitle} onChange={event => change("songTitle", event.target.value)} /><label htmlFor="song-url">Su enlace</label><input id="song-url" type="url" placeholder="https://open.spotify.com/…" maxLength={2000} value={draft.songUrl} onChange={event => change("songUrl", event.target.value)} /><small>Spotify, YouTube u otro enlace HTTPS. Vacía ambos campos para quitarla.</small></div>
                  <div className="admin-field-group">
                    <label htmlFor="letter-audio">Un mensajito con tu voz</label>
                    <small>Graba aquí mismo con tu micrófono o sube un archivo (MP3, M4A, AAC, OGG, WAV o WebM · Hasta 30 MB).</small>
                    <div className="admin-recorder">
                      {recorder.supported ? <div className="recorder-controls">
                        {recorder.status === "idle" && <button type="button" className="secondary" onClick={() => recorder.start(selected.id)}>● Grabar mi voz</button>}
                        {recorder.status === "requesting" && <span className="recorder-status">Pidiendo permiso para usar el micrófono…</span>}
                        {recorder.status === "recording" && <>
                          <span className="recorder-status is-recording"><i aria-hidden="true" /> Grabando… {recordingTime(recorder.seconds)}</span>
                          <button type="button" className="primary" onClick={() => recorder.stop()}>Detener</button>
                          <button type="button" className="text-button" onClick={() => recorder.cancel()}>Cancelar</button>
                        </>}
                        {recorder.status === "stopping" && <span className="recorder-status">Preparando tu audio…</span>}
                      </div> : <small>Este navegador no permite grabar directamente aquí; puedes subir un archivo de audio.</small>}
                      {recorder.error && <p className="editor-error" role="alert">{recorder.error}</p>}
                      {recorder.message && <p className="recorder-message" role="status">{recorder.message}</p>}
                    </div>
                    <small>O elige un archivo de audio desde tu dispositivo:</small>
                    <input key={`audio-${selected.id}`} id="letter-audio" type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.webm" onChange={event => upload("audio", event.target.files?.[0] ?? null)} />
                    {draft.audio && <p className="admin-file-name">{draft.audio.name}</p>}
                    {(selected.audio || draft.audio) && !draft.removeAudio && <button type="button" className="text-button" onClick={() => { change("audio", null); change("removeAudio", true); const input = document.getElementById("letter-audio") as HTMLInputElement; if (input) input.value = ""; }}>Quitar audio</button>}
                    {draft.removeAudio && <small>Se quitará al guardar.</small>}
                  </div>
                </fieldset>
              </form>
              <section className="admin-letter-preview" aria-label="Vista previa de la carta"><div className="preview-caption"><span>ASÍ LA VERÁ ELLA</span><small>Vista previa</small></div><article className="preview-paper"><div className="modal-heart">♡</div><p className="eyebrow">Carta del {date(selected.release)}</p><h2>{draft.title || "Tu cartita"}</h2><p className="letter-body">{draft.body || "Aquí irán tus palabras…"}</p>{draft.gesture && <p className="gesture">{draft.gesture}</p>}{photoPreview && <img className="modal-photo" src={photoPreview} alt="Su recuerdo" />}{draft.songUrl.startsWith("https://") && draft.songTitle && <a className="song-link" href={draft.songUrl} target="_blank" rel="noreferrer">♫ {draft.songTitle}</a>}{audioPreview && <audio controls preload="metadata" src={audioPreview} />}{previewError && <p className="editor-error">{previewError}</p>}<p className="sign">Con amor, {settings.authorName}. ♡</p></article></section>
            </div>
          </>}
        </>}
        {section === "settings" && <form id="settings-form" className="admin-form admin-settings-form" onSubmit={event => void saveContent(event, "settings")} noValidate><p className="eyebrow">TU TOQUE PERSONAL</p><h2>Su página, con tus palabras.</h2><p>Estos detalles aparecen en la portada y en la firma de las cartitas.</p><fieldset disabled={busy}>{settingFields.map(field => <div key={field.key}><label htmlFor={`setting-${field.key}`}>{field.label}</label>{field.multiline ? <textarea id={`setting-${field.key}`} rows={4} maxLength={field.max} value={settings[field.key]} onChange={event => { setSettings(current => ({ ...current, [field.key]: event.target.value })); setSettingsDirty(true); setMessage(""); }} /> : <input id={`setting-${field.key}`} type={field.type ?? "text"} maxLength={field.max} value={settings[field.key]} onChange={event => { setSettings(current => ({ ...current, [field.key]: event.target.value })); setSettingsDirty(true); setMessage(""); }} />}</div>)}</fieldset></form>}
        {section === "moods" && <form id="moods-form" className="admin-form admin-moods-form" onSubmit={event => void saveContent(event, "moods")} noValidate><p className="eyebrow">PARA CADA MOMENTO</p><h2>Ábreme cuando…</h2><p>Escribe mensajes distintos para cada situación. Ella descubrirá uno al azar, sin repetir el anterior.</p><fieldset disabled={busy}><label htmlFor="mood-select">¿Qué momento quieres preparar?</label><select id="mood-select" value={moodId} onChange={event => setMoodId(event.target.value)}>{moods.map(mood => <option key={mood.id} value={mood.id}>{mood.title}</option>)}</select>{selectedMood && <><label htmlFor="mood-title">El nombre del momento</label><input id="mood-title" maxLength={100} value={selectedMood.title} onChange={event => { setMoods(current => current.map(mood => mood.id === moodId ? { ...mood, title: event.target.value } : mood)); setMoodsDirty(true); }} />{selectedMood.letters.map((letter, index) => <div className="admin-mood-message" key={`${moodId}-${index}`}><span className="eyebrow">MENSAJITO {index + 1}</span><label htmlFor={`mood-heading-${index}`}>Título</label><input id={`mood-heading-${index}`} maxLength={120} value={letter.title} onChange={event => updateMood(index, "title", event.target.value)} /><label htmlFor={`mood-body-${index}`}>Tu mensaje</label><textarea id={`mood-body-${index}`} rows={5} maxLength={12000} value={letter.body} onChange={event => updateMood(index, "body", event.target.value)} /><label htmlFor={`mood-gesture-${index}`}>Un detalle opcional</label><input id={`mood-gesture-${index}`} maxLength={500} value={letter.gesture ?? ""} onChange={event => updateMood(index, "gesture", event.target.value)} /><button type="button" className="text-button" disabled={selectedMood.letters.length <= 2} onClick={() => { setMoods(current => current.map(mood => mood.id === moodId ? { ...mood, letters: mood.letters.filter((_, i) => i !== index) } : mood)); setMoodsDirty(true); }}>Quitar este mensaje</button></div>)}<button type="button" className="secondary" disabled={selectedMood.letters.length >= 12} onClick={() => { setMoods(current => current.map(mood => mood.id === moodId ? { ...mood, letters: [...mood.letters, { title: "", body: "", gesture: "" }] } : mood)); setMoodsDirty(true); }}>+ Agregar otro mensajito</button><small>Conserva entre 2 y 12 mensajes para que siempre haya algo diferente.</small></>}</fieldset></form>}
        <div className="admin-public-link"><a className="admin-girl-link" href={sitePath("/")} target="_blank" rel="noreferrer">Ver la página de ella ↗</a><span>Su página no muestra enlaces a este panel.</span></div>
        {activeForm && <div className="admin-savebar"><span>{busy ? "Guardando tus detalles…" : currentDirty ? "Tienes cambios sin guardar" : "Todo guardadito ♡"}</span><button type="submit" form={activeForm} className="primary" disabled={busy || !currentDirty}>{busy ? "Guardando…" : "Guardar cambios ♡"}</button></div>}
      </>}
    </main>
  </div>;
}
