"use client";

import { useEffect, useRef, useState } from "react";
import { recordedAudio } from "./audio-formats";

type Status = "idle" | "requesting" | "recording" | "stopping";
type Session = {
  stream: MediaStream | null; recorder: MediaRecorder | null; chunks: Blob[];
  timer?: ReturnType<typeof setInterval>; limit?: ReturnType<typeof setTimeout>;
  cancelled: boolean; failure: string; bytes: number; started: number;
};

function release(session: Session) {
  if (session.timer) clearInterval(session.timer);
  if (session.limit) clearTimeout(session.limit);
  session.stream?.getTracks().forEach(track => track.stop());
}

export function useAudioRecorder(onRecorded: (file: File) => void) {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const current = useRef<Session | null>(null);
  const mounted = useRef(false);
  const completed = useRef(onRecorded);
  useEffect(() => { completed.current = onRecorded; }, [onRecorded]);
  useEffect(() => {
    mounted.current = true;
    setSupported(window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined");
    return () => {
      mounted.current = false;
      const session = current.current;
      current.current = null;
      if (session) {
        session.cancelled = true;
        if (session.recorder && session.recorder.state !== "inactive") session.recorder.stop();
        release(session);
      }
    };
  }, []);

  function reset() {
    const session = current.current;
    current.current = null;
    if (session) {
      session.cancelled = true;
      if (session.recorder && session.recorder.state !== "inactive") session.recorder.stop();
      release(session);
    }
    setStatus("idle"); setSeconds(0); setError(""); setMessage("");
  }
  function cancel() { reset(); setMessage("Grabación cancelada."); }
  function stopSession(session: Session) {
    if (session.recorder && session.recorder.state !== "inactive") {
      if (mounted.current && current.current === session) setStatus("stopping");
      session.recorder.stop();
    }
    release(session);
  }
  function stop() { if (current.current) stopSession(current.current); }

  async function start(day: number) {
    if (current.current || !supported) return;
    setError(""); setMessage(""); setSeconds(0); setStatus("requesting");
    const session: Session = { stream: null, recorder: null, chunks: [], cancelled: false, failure: "", bytes: 0, started: 0 };
    current.current = session;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      session.stream = stream;
      if (!mounted.current || current.current !== session || session.cancelled) { release(session); return; }
      const candidates = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/ogg"];
      const mimeType = candidates.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 128_000 });
      session.recorder = recorder;
      recorder.ondataavailable = event => {
        if (session.cancelled || !event.data.size) return;
        session.chunks.push(event.data); session.bytes += event.data.size;
        if (session.bytes > 30 * 1024 * 1024) { session.failure = "La grabación supera los 30 MB. Graba un mensaje más corto."; stopSession(session); }
      };
      recorder.onerror = () => { session.failure = "La grabación se interrumpió. Vuelve a intentarlo."; stopSession(session); };
      recorder.onstop = () => {
        release(session);
        if (!mounted.current || current.current !== session || session.cancelled) return;
        current.current = null;
        setStatus("idle");
        try {
          if (session.failure) throw new Error(session.failure);
          const file = recordedAudio(session.chunks, recorder.mimeType, `mi-voz-dia-${day}-${Date.now()}`);
          completed.current(file);
          setMessage("Tu grabación está lista. Escúchala y pulsa Guardar cambios para dejarla en la carta.");
        } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo preparar el audio."); }
      };
      recorder.start(1000);
      session.started = performance.now();
      session.timer = setInterval(() => {
        if (mounted.current && current.current === session) setSeconds(Math.floor((performance.now() - session.started) / 1000));
      }, 1000);
      session.limit = setTimeout(() => stopSession(session), 10 * 60_000);
      setStatus("recording");
    } catch (cause) {
      release(session);
      if (!mounted.current || current.current !== session || session.cancelled) return;
      current.current = null;
      setStatus("idle");
      const name = cause instanceof DOMException ? cause.name : "";
      setError(name === "NotAllowedError" || name === "SecurityError"
        ? "Permite el micrófono en tu navegador para grabar. También puedes subir un archivo de audio."
        : name === "NotFoundError" ? "No encontramos un micrófono. Puedes conectar uno o subir un archivo de audio."
        : "No se pudo iniciar la grabación. Revisa el micrófono o sube un archivo de audio.");
    }
  }

  return { supported, status, seconds, error, message, active: status !== "idle", start, stop, cancel, reset };
}
