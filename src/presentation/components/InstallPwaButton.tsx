"use client";

import { useEffect, useState } from "react";
import { Download, Share, PlusSquare, X, Smartphone, Sparkles } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function InstallPwaButton() {
  const [isMobile, setIsMobile] = useState(false);
  const [isInstalled, setIsInstalled] = useState(true);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent || "";
    const mobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsMobile(mobileDevice);
    setIsIos(iosDevice);
    setIsInstalled(standalone);

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  // Solo mostrar si está en móvil y NO la tiene instalada
  if (!isMobile || isInstalled) {
    return null;
  }

  const canInstallAndroid = Boolean(deferredPrompt);
  if (!canInstallAndroid && !isIos) {
    return null;
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIos) {
      setShowIosGuide((prev) => !prev);
    }
  }

  return (
    <div className="mt-5">
      <div className="relative">
        {/* Halo suave brillante */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-500 opacity-65 blur-sm animate-pulse"
        />

        <button
          type="button"
          onClick={handleInstallClick}
          className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 p-3.5 text-left text-white shadow-lg shadow-emerald-500/25 transition active:scale-[0.98]"
        >
          {/* Destello deslizante animado */}
          <span
            aria-hidden
            className="pwa-shimmer-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />

          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm">
            <Smartphone className="h-5 w-5 text-white" />
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-85" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-300" />
            </span>
          </span>

          <div className="relative min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight">
                Instalar App
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Sparkles className="h-2.5 w-2.5" /> 1 toque
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-emerald-50/95">
              Agrega <strong>Rifa Simple</strong> a tu pantalla de inicio
            </p>
          </div>

          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm transition group-active:scale-95">
            <Download className="h-4 w-4 animate-bounce" />
          </span>
        </button>
      </div>

      {showIosGuide && isIos && (
        <div className="mt-2.5 rounded-xl border border-emerald-200 bg-white p-3.5 text-xs text-slate-700 shadow-sm">
          <div className="mb-1.5 flex items-center justify-between">
            <p className="font-bold text-slate-900">Cómo instalar en iPhone / iPad</p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ol className="space-y-1.5 text-slate-600">
            <li className="flex items-center gap-1.5">
              <span className="font-bold text-emerald-600">1.</span>
              Toca el botón <Share className="inline h-3.5 w-3.5 text-emerald-600" />{" "}
              <strong>Compartir</strong> en la barra de Safari.
            </li>
            <li className="flex items-center gap-1.5">
              <span className="font-bold text-emerald-600">2.</span>
              Elige <PlusSquare className="inline h-3.5 w-3.5 text-emerald-600" />{" "}
              <strong>Agregar a inicio</strong> y confirma.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
