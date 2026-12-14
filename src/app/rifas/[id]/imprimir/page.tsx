"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, Scissors, Loader2 } from "lucide-react";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import { formatCurrency, formatTicketNumber } from "@/presentation/utils/formatters";

type PrintFilter = "SOLD" | "ALL" | "RANGE";

export default function PrintTicketsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const raffleId = params.id;

  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<PrintFilter>("SOLD");
  const [rangeStart, setRangeStart] = useState("1");
  const [rangeEnd, setRangeEnd] = useState("100");
  const [withStub, setWithStub] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/raffles/${raffleId}`);
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setRaffle(data.raffle);
          setTickets(data.tickets || []);
          setRangeEnd(String(Math.min(100, data.raffle.totalTickets)));
          if ((data.tickets || []).length === 0) {
            setFilter("RANGE");
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [raffleId, router]);

  const ticketMap = useMemo(() => {
    const map = new Map<number, Ticket>();
    for (const t of tickets) map.set(t.ticketNumber, t);
    return map;
  }, [tickets]);

  const itemsToPrint = useMemo(() => {
    if (!raffle) return [];
    const list: { num: number; ticket: Ticket | null }[] = [];

    if (filter === "SOLD") {
      const sorted = [...tickets].sort((a, b) => a.ticketNumber - b.ticketNumber);
      return sorted.map((t) => ({ num: t.ticketNumber, ticket: t }));
    }

    const start =
      filter === "RANGE" ? Math.max(1, Number(rangeStart) || 1) : 1;
    const end =
      filter === "RANGE"
        ? Math.min(raffle.totalTickets, Number(rangeEnd) || raffle.totalTickets)
        : raffle.totalTickets;

    for (let num = start; num <= end; num++) {
      list.push({ num, ticket: ticketMap.get(num) ?? null });
    }
    return list;
  }, [raffle, tickets, ticketMap, filter, rangeStart, rangeEnd]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!raffle) {
    return (
      <div className="p-8 text-center">
        <p className="mb-3 font-bold">Rifa no encontrada</p>
        <Link href="/dashboard" className="text-indigo-600 underline">
          Volver
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-10 print:bg-white print:pb-0">
      {/* Barra de controles (oculta al imprimir) */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 shadow-sm no-print">
        <div className="mx-auto max-w-5xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link
                href={`/rifas/${raffle.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Volver
              </Link>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Tickets para Imprimir y Recortar ({itemsToPrint.length})
              </h1>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={itemsToPrint.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 sm:text-sm"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Guardar PDF
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setFilter("SOLD")}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  filter === "SOLD"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Solo vendidos ({tickets.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("RANGE")}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  filter === "RANGE"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Por rango
              </button>
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  filter === "ALL"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Todos (1-{raffle.totalTickets})
              </button>
            </div>

            {filter === "RANGE" && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Del</span>
                <input
                  type="number"
                  min={1}
                  max={raffle.totalTickets}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center font-semibold"
                />
                <span className="text-slate-500">al</span>
                <input
                  type="number"
                  min={1}
                  max={raffle.totalTickets}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center font-semibold"
                />
              </div>
            )}

            <label className="ml-auto flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={withStub}
                onChange={(e) => setWithStub(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Incluir talón desprendible
            </label>
          </div>
        </div>
      </div>

      {/* Hoja de tickets recortables */}
      <div className="mx-auto max-w-5xl p-3 print:max-w-none print:p-0">
        {itemsToPrint.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 no-print">
            No hay tickets seleccionados para imprimir. Cambia el filtro a{" "}
            <strong>Por rango</strong> o <strong>Todos</strong> para imprimir boletos en blanco.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 print:grid-cols-2 print:gap-2">
            {itemsToPrint.map(({ num, ticket }) => {
              const formatted = formatTicketNumber(num, raffle.totalTickets);
              return (
                <div
                  key={num}
                  className="print-ticket-card flex overflow-hidden rounded-lg border-2 border-dashed border-slate-400 bg-white text-slate-900"
                >
                  {/* Talón izquierdo opcional */}
                  {withStub && (
                    <div className="flex w-28 shrink-0 flex-col justify-between border-r-2 border-dashed border-slate-300 bg-slate-50 p-2.5">
                      <div>
                        <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          <Scissors className="h-2.5 w-2.5" /> Talón
                        </p>
                        <p className="mt-1 text-lg font-black leading-none text-indigo-800">
                          #{formatted}
                        </p>
                      </div>
                      <div className="mt-2 space-y-1 text-[9px] text-slate-700">
                        <p className="truncate">
                          <span className="font-semibold">Nom:</span>{" "}
                          {ticket?.buyerName || "___________"}
                        </p>
                        <p className="truncate">
                          <span className="font-semibold">Tel:</span>{" "}
                          {ticket?.buyerPhone || "___________"}
                        </p>
                        <p className="truncate">
                          <span className="font-semibold">CI:</span>{" "}
                          {ticket?.buyerCi || "___________"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Cuerpo principal del ticket */}
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {raffle.imageData && (
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={raffle.imageData}
                              alt={raffle.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                            Rifa Solidaria
                          </p>
                          <h2 className="truncate text-sm font-extrabold leading-tight text-slate-900">
                            {raffle.title}
                          </h2>
                          {raffle.prize && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-600">
                              Premio: {raffle.prize}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 rounded-lg border-2 border-indigo-700 bg-indigo-50 px-2.5 py-1 text-center">
                        <p className="text-[9px] font-bold uppercase text-indigo-700">
                          Ticket
                        </p>
                        <p className="text-base font-black leading-none text-indigo-900">
                          #{formatted}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1 border-t border-slate-200 pt-2 text-[11px]">
                      <p className="truncate">
                        <span className="font-semibold text-slate-500">Nombre:</span>{" "}
                        <span className="font-semibold text-slate-900">
                          {ticket?.buyerName || "_______________________________"}
                        </span>
                      </p>
                      <div className="flex justify-between gap-2">
                        <p className="truncate">
                          <span className="font-semibold text-slate-500">Tel:</span>{" "}
                          {ticket?.buyerPhone || "_____________"}
                        </p>
                        <p className="truncate">
                          <span className="font-semibold text-slate-500">CI:</span>{" "}
                          {ticket?.buyerCi || "___________"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span>
                        {raffle.drawDate ? `Sorteo: ${raffle.drawDate}` : "¡Mucha suerte!"}
                      </span>
                      {raffle.ticketPrice > 0 && (
                        <span className="font-bold text-slate-700">
                          Valor: {formatCurrency(raffle.ticketPrice, raffle.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
