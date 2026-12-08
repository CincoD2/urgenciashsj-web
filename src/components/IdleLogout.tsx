"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { LOCAL_STORAGE_KEY, SESSION_STORAGE_KEY, syncBrowserSession } from "@/lib/sessionKeys";

const DEFAULT_IDLE_MINUTES = 5;
const DEFAULT_WARNING_SECONDS = 30;

function generateSessionId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function IdleLogout() {
  const { status } = useSession();
  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_WARNING_SECONDS);
  const [idleMinutes, setIdleMinutes] = useState(DEFAULT_IDLE_MINUTES);
  const [warningSeconds, setWarningSeconds] = useState(DEFAULT_WARNING_SECONDS);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (warnTimer.current) clearTimeout(warnTimer.current);
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    idleTimer.current = null;
    warnTimer.current = null;
    countdownTimer.current = null;
  }, []);

  const handleSignOut = useCallback(() => {
    clearTimers();
    setWarningOpen(false);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Storage restrictions must not prevent signing out.
      }
    }
    signOut({ callbackUrl: "/logout" });
  }, [clearTimers]);

  const scheduleTimers = useCallback(() => {
    clearTimers();
    setWarningOpen(false);
    setSecondsLeft(warningSeconds);

    warnTimer.current = setTimeout(() => {
      setWarningOpen(true);
      setSecondsLeft(warningSeconds);
      countdownTimer.current = setInterval(() => {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
      }, 1000);
    }, idleMinutes * 60 * 1000 - warningSeconds * 1000);

    idleTimer.current = setTimeout(() => {
      handleSignOut();
    }, idleMinutes * 60 * 1000);
  }, [clearTimers, handleSignOut, idleMinutes, warningSeconds]);

  const handleStay = () => {
    scheduleTimers();
  };

  useEffect(() => {
    if (status !== "authenticated") {
      clearTimers();
      return;
    }

    if (typeof window === "undefined") return;

    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { idleMinutes?: number; warningSeconds?: number };
        if (!active) return;
        if (data.idleMinutes && data.idleMinutes > 0) setIdleMinutes(data.idleMinutes);
        if (data.warningSeconds && data.warningSeconds > 0) setWarningSeconds(data.warningSeconds);
      } catch {
        // ignore fetch errors and keep defaults
      }
    })();

    try {
      syncBrowserSession(localStorage, sessionStorage, generateSessionId);
    } catch {
      // Some browser privacy settings block access to the storage objects.
    }

    const activityHandler = () => scheduleTimers();
    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((event) => window.addEventListener(event, activityHandler, { passive: true }));
    const startTimer = setTimeout(scheduleTimers, 0);

    return () => {
      clearTimeout(startTimer);
      events.forEach((event) => window.removeEventListener(event, activityHandler));
      clearTimers();
      active = false;
    };
  }, [status, clearTimers, scheduleTimers]);

  if (status !== "authenticated" || !warningOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Sesión inactiva</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">Se cerrará en {secondsLeft}s</h2>
        <p className="mt-2 text-sm text-slate-600">
          Por seguridad, tu sesión se cerrará por inactividad.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleStay}
            className="rounded-md bg-[#2b5d68] px-4 py-2 text-sm font-semibold text-white"
          >
            Mantener sesión
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
