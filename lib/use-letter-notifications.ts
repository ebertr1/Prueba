"use client";

import { useEffect, useRef, useState } from "react";
import type { Calendar } from "./calendar-types";
import { sitePath } from "./site-path";

const preferenceKey = "cerquita-notifications";

export function useLetterNotifications(calendar: Calendar | null, opened: number[]) {
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const previous = useRef<Map<number, boolean> | null>(null);
  const registration = useRef<Promise<ServiceWorkerRegistration> | null>(null);

  function worker() {
    if (!registration.current) {
      registration.current = navigator.serviceWorker.register(sitePath("/sw.js"), { updateViaCache: "none" })
        .then(() => new Promise<ServiceWorkerRegistration>((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error("worker timeout")), 8000);
          navigator.serviceWorker.ready.then(ready => { clearTimeout(timeout); resolve(ready); }, reject);
        })).catch(error => { registration.current = null; throw error; });
    }
    return registration.current;
  }

  useEffect(() => {
    const supported = window.isSecureContext && "Notification" in window && "serviceWorker" in navigator;
    setAvailable(supported);
    if (!supported) return;
    try {
      if (Notification.permission === "granted" && localStorage.getItem(preferenceKey) === "enabled") setEnabled(true);
    } catch {}
  }, []);

  useEffect(() => {
    if (!calendar) return;
    const before = previous.current;
    previous.current = new Map(calendar.days.map(day => [day.id, day.unlocked]));
    if (!enabled || !before) return;
    if (Notification.permission !== "granted") {
      setEnabled(false);
      setMessage("Los avisos están bloqueados. Puedes usar los recordatorios de tu calendario.");
      return;
    }
    const newlyReady = calendar.days.filter(day => day.unlocked && before.get(day.id) === false && !opened.includes(day.id));
    const latest = newlyReady[newlyReady.length - 1];
    if (!latest) return;
    const notifiedKey = `cerquita-notified-${latest.id}-${latest.release}`;
    try { if (localStorage.getItem(notifiedKey)) return; } catch {}
    let alive = true;
    void worker().then(async ready => {
      if (!alive) return;
      // La etiqueta y el registro local evitan repetir el aviso en las siguientes consultas.
      try { if (localStorage.getItem(notifiedKey)) return; localStorage.setItem(notifiedKey, "1"); } catch {}
      try {
        await ready.showNotification("Tu cartita ya está lista ♡", {
          body: "Te dejé un pedacito de mi cariño. Toca para abrirlo.",
          icon: sitePath("/favicon.svg"), tag: notifiedKey, data: { day: latest.id },
        });
      } catch (error) {
        try { localStorage.removeItem(notifiedKey); } catch {}
        throw error;
      }
    }).catch(() => {
      if (alive) setMessage("No se pudo mostrar el aviso. Tu carta sigue aquí; también puedes guardar recordatorios en tu calendario.");
    });
    return () => { alive = false; };
    // El worker se registra solo cuando hacen falta avisos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendar, enabled, opened]);

  async function toggle() {
    if (enabled) {
      setEnabled(false);
      try { localStorage.removeItem(preferenceKey); } catch {}
      setMessage("Avisos de esta web desactivados.");
      return;
    }
    if (!available) return;
    setBusy(true);
    setMessage("");
    try {
      // El permiso se pide únicamente después de tocar el botón.
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage(permission === "denied"
          ? "Los avisos están bloqueados en tu navegador. Usa tu calendario o cambia el permiso de este sitio."
          : "No activamos los avisos. Puedes usar los recordatorios de tu calendario.");
        return;
      }
      const ready = await worker();
      await ready.showNotification("Ya puedo avisarte ♡", {
        body: "Con esta página abierta, te avisaré cuando tu cartita esté lista.",
        icon: sitePath("/favicon.svg"), tag: "cerquita-welcome",
      });
      setEnabled(true);
      try { localStorage.setItem(preferenceKey, "enabled"); } catch {}
      setMessage("Listo. Te avisaré mientras tengas esta página abierta.");
    } catch {
      setMessage("Este navegador no pudo activar los avisos. Guarda las cartas en tu calendario para recibir sus recordatorios.");
    } finally { setBusy(false); }
  }

  return { available, enabled, busy, message, toggle };
}
