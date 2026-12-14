"use client";

import { useEffect, useState } from "react";
import { Download, Share, PlusSquare, X } from "lucide-react";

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

  // En Android/Chrome esperamos el evento nativo beforeinstallprompt; en iOS mostramos la guía rápida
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
    <div className="mt-4">
      <button
        type="button"
        onClick={handleInstallClick}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-100 active:scale-[0.99]"
      >
        <Download className="h-4 w-4" />
        <span>Instalar Rifa Simple</span>
      </button>

      {showIosGuide && isIos && (
        <div className="mt-2.5 rounded-xl border border-indigo-100 bg-white p-3.5 text-xs text-slate-700 shadow-sm">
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
              <span className="font-bold text-indigo-600">1.</span>
              Toca el botón <Share className="inline h-3.5 w-3.5 text-indigo-600" />{" "}
              <strong>Compartir</strong> en la barra de Safari.
            </li>
            <li className="flex items-center gap-1.5">
              <span className="font-bold text-indigo-600">2.</span>
              Elige <PlusSquare className="inline h-3.5 w-3.5 text-indigo-600" />{" "}
              <strong>Agregar a inicio</strong> y confirma.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
