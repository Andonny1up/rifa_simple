"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Search,
  Ticket as TicketIcon,
  Award,
  Calendar,
  CheckCircle2,
  Trophy,
  Loader2,
} from "lucide-react";
import type { PublicRaffleLookupResult } from "@/application/use-cases/tickets/PublicLookupTicketsUseCase";
import { formatCurrency, formatDateTime, formatTicketNumber } from "@/presentation/utils/formatters";

const BLOCK_SIZE = 100;

function PublicLookupContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [data, setData] = useState<PublicRaffleLookupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeBlock, setActiveBlock] = useState(0);
  const [hasSearched, setHasSearched] = useState(Boolean(searchParams.get("q")));

  async function fetchLookup(searchTerm?: string) {
    setSearching(true);
    try {
      const qs = searchTerm?.trim()
        ? `?q=${encodeURIComponent(searchTerm.trim())}`
        : "";
      const res = await fetch(`/api/public/raffles/${slug}${qs}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Rifa no encontrada");
        return;
      }
      setData(json);
    } catch {
      setError("No se pudo conectar para consultar esta rifa");
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }

  useEffect(() => {
    fetchLookup(searchParams.get("q") ?? undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const soldSet = useMemo(() => new Set(data?.soldNumbers ?? []), [data]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setHasSearched(true);
    fetchLookup(query);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <TicketIcon className="mb-3 h-10 w-10 text-slate-300" />
        <h1 className="text-lg font-bold text-slate-800">
          {error || "Rifa no disponible"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Verifica que el enlace compartido esté completo.
        </p>
      </div>
    );
  }

  const { raffle, matchedTickets, winners } = data;
  const totalBlocks = Math.ceil(raffle.totalTickets / BLOCK_SIZE);
  const blockStart = activeBlock * BLOCK_SIZE + 1;
  const blockEnd = Math.min(raffle.totalTickets, (activeBlock + 1) * BLOCK_SIZE);
  const blockNumbers: number[] = [];
  for (let n = blockStart; n <= blockEnd; n++) blockNumbers.push(n);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-slate-50 to-slate-50 pb-10">
      {/* Header solidario */}
      <div className="bg-indigo-700 px-4 pb-10 pt-7 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <TicketIcon className="h-3.5 w-3.5" /> Consulta Pública de Tickets
          </div>
          <div className="flex items-center gap-3.5">
            {raffle.imageData && (
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white/30 bg-white/10 shadow-md sm:h-20 sm:w-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={raffle.imageData}
                  alt={raffle.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                {raffle.title}
              </h1>
              {raffle.description && (
                <p className="mt-1.5 text-sm text-indigo-100">{raffle.description}</p>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-indigo-100">
            {raffle.prize && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Award className="h-3.5 w-3.5 text-amber-300" /> {raffle.prize}
              </span>
            )}
            {raffle.drawDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Sorteo: {raffle.drawDate}
              </span>
            )}
            {raffle.ticketPrice > 0 && (
              <span className="font-semibold">
                Valor: {formatCurrency(raffle.ticketPrice, raffle.currency)}
              </span>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto -mt-6 max-w-2xl space-y-4 px-3 sm:px-4">
        {/* Ganadores oficiales (si existen) */}
        {winners.length > 0 && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-amber-900">
              <Trophy className="h-4 w-4 text-amber-600" /> Ganadores del Sorteo
            </h2>
            <div className="space-y-2">
              {winners.map((w, idx) => (
                <div
                  key={`${w.ticketNumber}-${idx}`}
                  className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-sm font-black text-white">
                      #{formatTicketNumber(w.ticketNumber, raffle.totalTickets)}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{w.buyerName}</p>
                      {w.prizeLabel && (
                        <p className="text-xs text-amber-700">{w.prizeLabel}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Buscador de ticket */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-sm font-bold text-slate-900">
            Consulta tu ticket
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Ingresa tu número de ticket, nombre completo, CI o últimos dígitos de tu teléfono.
          </p>

          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ej. 042, Juan Pérez o CI..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-base sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Buscar"
              )}
            </button>
          </form>

          {/* Resultados de consulta */}
          {hasSearched && query.trim() && (
            <div className="mt-4">
              {matchedTickets.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                  No se encontraron tickets vendidos para{" "}
                  <strong>&ldquo;{query.trim()}&rdquo;</strong>.
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Resultados encontrados ({matchedTickets.length})
                  </p>
                  {matchedTickets.map((t) => (
                    <div
                      key={t.ticketNumber}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="rounded-xl bg-emerald-600 px-3 py-1.5 text-base font-black text-white">
                          #{formatTicketNumber(t.ticketNumber, raffle.totalTickets)}
                        </span>
                        <div>
                          <p className="flex items-center gap-1 text-sm font-bold text-slate-900">
                            {t.buyerName}
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </p>
                          <p className="text-xs text-slate-600">
                            Tel: {t.buyerPhoneMasked}
                            {t.buyerCiMasked ? ` • CI: ${t.buyerCiMasked}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Registrado: {formatDateTime(t.soldAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tablero de disponibilidad */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Disponibilidad de números
              </h2>
              <p className="text-xs text-slate-500">
                {raffle.soldCount} vendidos •{" "}
                {Math.max(0, raffle.totalTickets - raffle.soldCount)} disponibles
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-slate-600">
                <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
                Libre
              </span>
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="h-3 w-3 rounded bg-emerald-500" />
                Vendido
              </span>
            </div>
          </div>

          {totalBlocks > 1 && (
            <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
              {Array.from({ length: totalBlocks }, (_, idx) => {
                const s = idx * BLOCK_SIZE + 1;
                const e = Math.min(raffle.totalTickets, (idx + 1) * BLOCK_SIZE);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveBlock(idx)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      activeBlock === idx
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s}-{e}
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {blockNumbers.map((num) => {
              const isSold = soldSet.has(num);
              const formatted = formatTicketNumber(num, raffle.totalTickets);
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (isSold) {
                      setQuery(String(num));
                      setHasSearched(true);
                      fetchLookup(String(num));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className={`rounded-lg border py-2 text-center text-xs font-bold transition ${
                    isSold
                      ? "border-emerald-300 bg-emerald-500 text-white hover:bg-emerald-600"
                      : "cursor-default border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {formatted}
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function PublicLookupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      }
    >
      <PublicLookupContent />
    </Suspense>
  );
}
