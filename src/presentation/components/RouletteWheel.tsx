"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Trophy, RotateCw, CheckCircle2, Loader2 } from "lucide-react";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import { formatTicketNumber } from "@/presentation/utils/formatters";

interface RouletteWheelProps {
  raffle: Raffle;
  eligibleTickets: Ticket[];
  onRecordWinner: (ticket: Ticket, prizeLabel: string) => Promise<void>;
}

const SLICE_COLORS = [
  "#4f46e5",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];

function secureRandomInt(maxExclusive: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % maxExclusive;
}

export function RouletteWheel({
  raffle,
  eligibleTickets,
  onRecordWinner,
}: RouletteWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<Ticket | null>(null);
  const [prizeLabel, setPrizeLabel] = useState(raffle.prize || "Premio Principal");
  const [savingWinner, setSavingWinner] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Para mantener la ruleta legible incluso con 500 tickets, mostramos hasta 24 segmentos visuales
  // asegurando siempre que el ganador real seleccionado aleatoriamente esté en el segmento aterrizado.
  const [wheelTickets, setWheelTickets] = useState<Ticket[]>([]);

  const defaultDisplaySlice = useMemo(() => {
    if (eligibleTickets.length <= 24) return eligibleTickets;
    const step = eligibleTickets.length / 24;
    const sample: Ticket[] = [];
    for (let i = 0; i < 24; i++) {
      sample.push(eligibleTickets[Math.floor(i * step)]);
    }
    return sample;
  }, [eligibleTickets]);

  const activeSlice = wheelTickets.length > 0 ? wheelTickets : defaultDisplaySlice;

  useEffect(() => {
    setWheelTickets([]);
    setWinner(null);
    setSavedNotice(false);
  }, [eligibleTickets.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 340;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 8;

    ctx.clearRect(0, 0, size, size);

    if (activeSlice.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Sin tickets vendidos", cx, cy);
      return;
    }

    const sliceAngle = (Math.PI * 2) / activeSlice.length;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    activeSlice.forEach((ticket, i) => {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Etiqueta del número
      ctx.save();
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = activeSlice.length > 16 ? "bold 11px sans-serif" : "bold 13px sans-serif";
      const label = `#${formatTicketNumber(ticket.ticketNumber, raffle.totalTickets)}`;
      ctx.fillText(label, radius - 14, 4);
      ctx.restore();
    });

    // Centro de la ruleta
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#312e81";
    ctx.stroke();

    ctx.restore();
  }, [activeSlice, rotation, raffle.totalTickets]);

  function handleSpin() {
    if (spinning || eligibleTickets.length === 0) return;
    setWinner(null);
    setSavedNotice(false);
    setSpinning(true);

    // 1. Elegir ganador real con entropía criptográfica sobre TODOS los elegibles
    const pickedWinner = eligibleTickets[secureRandomInt(eligibleTickets.length)];

    // 2. Construir hasta 24 segmentos incluyendo al ganador
    let displayList: Ticket[];
    if (eligibleTickets.length <= 24) {
      displayList = [...eligibleTickets];
    } else {
      const others = eligibleTickets.filter((t) => t.id !== pickedWinner.id);
      const chosen = new Set<Ticket>([pickedWinner]);
      while (chosen.size < 24 && others.length > 0) {
        const idx = secureRandomInt(others.length);
        chosen.add(others.splice(idx, 1)[0]);
      }
      displayList = Array.from(chosen);
      // Mezclar Fisher-Yates
      for (let i = displayList.length - 1; i > 0; i--) {
        const j = secureRandomInt(i + 1);
        [displayList[i], displayList[j]] = [displayList[j], displayList[i]];
      }
    }

    setWheelTickets(displayList);

    const winnerIdx = displayList.findIndex((t) => t.id === pickedWinner.id);
    const sliceAngle = (Math.PI * 2) / displayList.length;

    // El puntero está arriba (-PI/2). Queremos que el centro del segmento ganador quede en -PI/2.
    const winnerCenterAngle = winnerIdx * sliceAngle + sliceAngle / 2;
    const pointerAngle = -Math.PI / 2;

    const currentNormalized = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredNormalized =
      (((pointerAngle - winnerCenterAngle) % (Math.PI * 2)) + Math.PI * 2) %
      (Math.PI * 2);
    const deltaAngle =
      ((desiredNormalized - currentNormalized + Math.PI * 2) % (Math.PI * 2)) +
      Math.PI * 2 * (6 + secureRandomInt(3));

    const startRotation = rotation;
    const targetRotation = startRotation + deltaAngle;
    const durationMs = 4600;
    const startTime = performance.now();

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease-out cubic/quartic suave
      const eased = 1 - Math.pow(1 - progress, 4);
      setRotation(startRotation + (targetRotation - startRotation) * eased);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        setWinner(pickedWinner);
      }
    }

    requestAnimationFrame(animate);
  }

  async function handleSaveWinner() {
    if (!winner) return;
    setSavingWinner(true);
    try {
      await onRecordWinner(winner, prizeLabel);
      setSavedNotice(true);
    } finally {
      setSavingWinner(false);
    }
  }

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 w-full max-w-sm">
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Premio a sortear
        </label>
        <input
          type="text"
          value={prizeLabel}
          onChange={(e) => setPrizeLabel(e.target.value)}
          placeholder="Ej. 1er Premio — Canasta Familiar"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Puntero superior + Canvas */}
      <div className="relative flex items-center justify-center">
        <div
          className="absolute -top-2 z-10 h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-rose-600 drop-shadow-md"
          aria-hidden
        />
        <canvas
          ref={canvasRef}
          className="h-[310px] w-[310px] sm:h-[340px] sm:w-[340px]"
        />
      </div>

      <p className="mt-2 text-center text-xs text-slate-500">
        Participando: <strong className="text-slate-800">{eligibleTickets.length}</strong>{" "}
        {eligibleTickets.length === 1 ? "ticket vendido" : "tickets vendidos"}
      </p>

      <button
        type="button"
        disabled={spinning || eligibleTickets.length === 0}
        onClick={handleSpin}
        className="mt-4 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-200 transition active:scale-[0.98] disabled:opacity-50"
      >
        <RotateCw className={`h-5 w-5 ${spinning ? "animate-spin" : ""}`} />
        {spinning ? "Sorteando..." : "Girar Ruleta"}
      </button>

      {winner && !spinning && (
        <div className="mt-5 w-full max-w-md rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 p-5 text-center shadow-md">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-white shadow">
            <Trophy className="h-6 w-6" />
          </div>
          <p className="flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-amber-700">
            <Sparkles className="h-3.5 w-3.5" /> ¡Ticket Ganador!
          </p>
          <p className="mt-1 text-4xl font-black tracking-tight text-slate-900">
            #{formatTicketNumber(winner.ticketNumber, raffle.totalTickets)}
          </p>
          <p className="mt-2 text-lg font-bold text-indigo-900">{winner.buyerName}</p>
          <p className="text-sm text-slate-600">
            Tel: {winner.buyerPhone}
            {winner.buyerCi ? ` • CI: ${winner.buyerCi}` : ""}
          </p>

          <div className="mt-4">
            {savedNotice ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Ganador guardado en el historial
              </div>
            ) : (
              <button
                type="button"
                disabled={savingWinner}
                onClick={handleSaveWinner}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingWinner && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar como Ganador Oficial
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
