"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Trophy, Trash2, Loader2 } from "lucide-react";
import type { PublicUser } from "@/domain/entities/User";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import type { DrawWinner } from "@/domain/entities/DrawWinner";
import { AppShell } from "@/presentation/components/AppShell";
import { RouletteWheel } from "@/presentation/components/RouletteWheel";
import { formatDateTime, formatTicketNumber } from "@/presentation/utils/formatters";

export default function RaffleDrawPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const raffleId = params.id;

  const [user, setUser] = useState<PublicUser | null>(null);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [winners, setWinners] = useState<DrawWinner[]>([]);
  const [excludeWinners, setExcludeWinners] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me");
        const meData = await meRes.json();
        if (!meData.user) {
          router.replace("/login");
          return;
        }
        setUser(meData.user);

        const res = await fetch(`/api/raffles/${raffleId}`);
        if (res.ok) {
          const data = await res.json();
          setRaffle(data.raffle);
          setTickets(data.tickets || []);
          setWinners(data.winners || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [raffleId, router]);

  const eligibleTickets = useMemo(() => {
    if (!excludeWinners) return tickets;
    const wonNumbers = new Set(winners.map((w) => w.ticketNumber));
    return tickets.filter((t) => !wonNumbers.has(t.ticketNumber));
  }, [tickets, winners, excludeWinners]);

  async function handleRecordWinner(ticket: Ticket, prizeLabel: string) {
    if (!raffle) return;
    const res = await fetch(`/api/raffles/${raffle.id}/winners`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketNumber: ticket.ticketNumber,
        prizeLabel,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setWinners((prev) => [data.winner, ...prev]);
    } else {
      alert(data.error || "No se pudo guardar el ganador");
    }
  }

  async function handleDeleteWinner(winnerId: string) {
    if (!raffle || !confirm("¿Quitar este ganador del historial?")) return;
    const res = await fetch(`/api/raffles/${raffle.id}/winners/${winnerId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setWinners((prev) => prev.filter((w) => w.id !== winnerId));
    }
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!raffle) {
    return (
      <AppShell user={user}>
        <p className="py-10 text-center font-bold">Rifa no encontrada</p>
      </AppShell>
    );
  }

  return (
    <AppShell user={user}>
      <div className="mb-4">
        <Link
          href={`/rifas/${raffle.id}`}
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a {raffle.title}
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Ruleta de Sorteo
            </h1>
            <p className="text-xs text-slate-500">
              Sorteo aleatorio transparente solo entre tickets vendidos
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={excludeWinners}
              onChange={(e) => setExcludeWinners(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Excluir ya premiados
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <RouletteWheel
          raffle={raffle}
          eligibleTickets={eligibleTickets}
          onRecordWinner={handleRecordWinner}
        />
      </div>

      {/* Historial de ganadores */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
          <Trophy className="h-4 w-4 text-amber-500" />
          Ganadores Registrados ({winners.length})
        </h2>

        {winners.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Aún no hay ganadores oficiales registrados para esta rifa.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {winners.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 rounded-xl bg-amber-100 px-3 py-1.5 text-sm font-black text-amber-800">
                    #{formatTicketNumber(w.ticketNumber, raffle.totalTickets)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {w.buyerName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {w.prizeLabel || "Premio"} • Tel: {w.buyerPhone}
                      {w.buyerCi ? ` • CI: ${w.buyerCi}` : ""}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(w.drawnAt)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteWinner(w.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Eliminar registro"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
