"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Printer,
  Share2,
  Dices,
  Users,
  Settings,
  Search,
  Check,
  Loader2,
  ExternalLink,
  Trash2,
  LayoutGrid,
  List,
} from "lucide-react";
import type { PublicUser } from "@/domain/entities/User";
import type { Raffle, RaffleOrganizer } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import type { DrawWinner } from "@/domain/entities/DrawWinner";
import { AppShell } from "@/presentation/components/AppShell";
import { TicketModal } from "@/presentation/components/TicketModal";
import { OrganizersModal } from "@/presentation/components/OrganizersModal";
import { RaffleFormModal } from "@/presentation/components/RaffleFormModal";
import { exportRaffleToExcel } from "@/presentation/utils/exportExcel";
import { exportRaffleToPdf } from "@/presentation/utils/exportPdf";
import { formatCurrency, formatDateTime, formatTicketNumber } from "@/presentation/utils/formatters";

type FilterMode = "ALL" | "AVAILABLE" | "SOLD";
type ViewMode = "GRID" | "LIST";
const BLOCK_SIZE = 100;

export default function RaffleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const raffleId = params.id;

  const [user, setUser] = useState<PublicUser | null>(null);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [organizers, setOrganizers] = useState<RaffleOrganizer[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [winners, setWinners] = useState<DrawWinner[]>([]);
  const [canManageSettings, setCanManageSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("GRID");
  const [activeBlock, setActiveBlock] = useState(0);

  const [selectedTicketNum, setSelectedTicketNum] = useState<number | null>(null);
  const [showOrganizers, setShowOrganizers] = useState(false);
  const [showEditRaffle, setShowEditRaffle] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.replace("/login");
        return;
      }
      setUser(meData.user);

      const res = await fetch(`/api/raffles/${raffleId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cargar la rifa");
        return;
      }

      setRaffle(data.raffle);
      setOrganizers(data.organizers || []);
      setTickets(data.tickets || []);
      setWinners(data.winners || []);
      setCanManageSettings(Boolean(data.canManageSettings));
    } catch {
      setError("Error de conexión al cargar la rifa");
    } finally {
      setLoading(false);
    }
  }, [raffleId, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const ticketMap = useMemo(() => {
    const map = new Map<number, Ticket>();
    for (const t of tickets) {
      map.set(t.ticketNumber, t);
    }
    return map;
  }, [tickets]);

  const totalBlocks = raffle ? Math.ceil(raffle.totalTickets / BLOCK_SIZE) : 1;

  useEffect(() => {
    if (activeBlock >= totalBlocks) {
      setActiveBlock(0);
    }
  }, [activeBlock, totalBlocks]);

  const normalizedSearch = search.trim().toLowerCase();

  // Números a mostrar en grilla
  const gridNumbers = useMemo(() => {
    if (!raffle) return [];
    const list: number[] = [];

    if (normalizedSearch) {
      const numericOnly = /^\d+$/.test(normalizedSearch)
        ? Number(normalizedSearch)
        : null;
      for (let num = 1; num <= raffle.totalTickets; num++) {
        const t = ticketMap.get(num);
        if (filter === "SOLD" && !t) continue;
        if (filter === "AVAILABLE" && t) continue;

        const numMatch =
          numericOnly !== null &&
          (num === numericOnly ||
            formatTicketNumber(num, raffle.totalTickets).includes(normalizedSearch));
        const buyerMatch =
          t &&
          (t.buyerName.toLowerCase().includes(normalizedSearch) ||
            t.buyerPhone.toLowerCase().includes(normalizedSearch) ||
            (t.buyerCi && t.buyerCi.toLowerCase().includes(normalizedSearch)));

        if (numMatch || buyerMatch) {
          list.push(num);
        }
      }
      return list;
    }

    const start = activeBlock * BLOCK_SIZE + 1;
    const end = Math.min(raffle.totalTickets, (activeBlock + 1) * BLOCK_SIZE);
    for (let num = start; num <= end; num++) {
      const t = ticketMap.get(num);
      if (filter === "SOLD" && !t) continue;
      if (filter === "AVAILABLE" && t) continue;
      list.push(num);
    }
    return list;
  }, [raffle, activeBlock, filter, normalizedSearch, ticketMap]);

  // Tickets vendidos filtrados para vista Lista
  const filteredSoldTickets = useMemo(() => {
    const sorted = [...tickets].sort((a, b) => a.ticketNumber - b.ticketNumber);
    if (!normalizedSearch) return sorted;
    return sorted.filter((t) => {
      const numStr = raffle
        ? formatTicketNumber(t.ticketNumber, raffle.totalTickets)
        : String(t.ticketNumber);
      return (
        numStr.includes(normalizedSearch) ||
        String(t.ticketNumber) === normalizedSearch ||
        t.buyerName.toLowerCase().includes(normalizedSearch) ||
        t.buyerPhone.toLowerCase().includes(normalizedSearch) ||
        (t.buyerCi && t.buyerCi.toLowerCase().includes(normalizedSearch))
      );
    });
  }, [tickets, normalizedSearch, raffle]);

  function handleCopyPublicLink() {
    if (!raffle) return;
    const url = `${window.location.origin}/consulta/${raffle.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  }

  async function handleDeleteRaffle() {
    if (!raffle) return;
    if (
      !confirm(
        `¿Seguro que deseas eliminar la rifa "${raffle.title}" y todos sus tickets? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/raffles/${raffle.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
    } else {
      const data = await res.json();
      alert(data.error || "No se pudo eliminar la rifa");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !raffle || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 text-center">
        <p className="mb-3 text-base font-bold text-slate-800">
          {error || "Rifa no encontrada"}
        </p>
        <Link
          href="/dashboard"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  const soldCount = tickets.length;
  const availableCount = Math.max(0, raffle.totalTickets - soldCount);
  const progressPct = Math.min(
    100,
    Math.round((soldCount / Math.max(1, raffle.totalTickets)) * 100)
  );

  return (
    <AppShell user={user}>
      {/* Cabecera de la rifa */}
      <div className="mb-4">
        <Link
          href="/dashboard"
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Mis Rifas
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-3">
              {raffle.imageData && (
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-16 sm:w-16">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={raffle.imageData}
                    alt={raffle.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold leading-tight text-slate-900 sm:text-2xl">
                  {raffle.title}
                </h1>
                {raffle.prize && (
                  <p className="mt-0.5 text-xs font-medium text-indigo-700 sm:text-sm">
                    Premio: {raffle.prize}
                  </p>
                )}
                {raffle.drawDate && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Fecha de sorteo: {raffle.drawDate}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowOrganizers(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="Organizadores"
              >
                <Users className="h-4 w-4 text-indigo-600" />
                <span>{organizers.length}</span>
              </button>

              {canManageSettings && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowEditRaffle(true)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100"
                    title="Editar rifa y cantidad de números"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteRaffle}
                    className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                    title="Eliminar rifa"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Métricas rápidas */}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-emerald-50 p-2.5">
              <p className="text-lg font-extrabold text-emerald-700 sm:text-xl">
                {soldCount}
              </p>
              <p className="text-[11px] font-semibold text-emerald-800/80">Vendidos</p>
            </div>
            <div className="rounded-xl bg-slate-100 p-2.5">
              <p className="text-lg font-extrabold text-slate-800 sm:text-xl">
                {availableCount}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">Disponibles</p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-2.5">
              <p className="text-lg font-extrabold text-indigo-700 sm:text-xl">
                {raffle.ticketPrice > 0
                  ? formatCurrency(soldCount * raffle.ticketPrice, raffle.currency)
                  : `${progressPct}%`}
              </p>
              <p className="text-[11px] font-semibold text-indigo-800/80">
                {raffle.ticketPrice > 0 ? "Recaudado" : "Avance"}
              </p>
            </div>
          </div>

          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Acciones en 1 clic */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <button
          type="button"
          onClick={() => exportRaffleToExcel(raffle, tickets, false)}
          disabled={tickets.length === 0}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-xs font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50 disabled:opacity-50"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span>Excel</span>
        </button>

        <button
          type="button"
          onClick={() => exportRaffleToPdf(raffle, tickets)}
          disabled={tickets.length === 0}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-50 disabled:opacity-50"
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span>PDF Tabla</span>
        </button>

        <Link
          href={`/rifas/${raffle.id}/imprimir`}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Printer className="h-4 w-4 shrink-0 text-indigo-600" />
          <span>Imprimir Tickets</span>
        </Link>

        <Link
          href={`/rifas/${raffle.id}/sorteo`}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-100"
        >
          <Dices className="h-4 w-4 shrink-0" />
          <span>Ruleta {winners.length > 0 ? `(${winners.length})` : ""}</span>
        </Link>

        <div className="col-span-2 flex gap-1.5 sm:col-span-1">
          <button
            type="button"
            onClick={handleCopyPublicLink}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                <span>¡Copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 shrink-0" />
                <span>Consulta</span>
              </>
            )}
          </button>
          <Link
            href={`/consulta/${raffle.slug}`}
            target="_blank"
            title="Abrir página pública de consulta"
            className="flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-indigo-700 hover:bg-indigo-100"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Buscador, filtros y cambio de vista */}
      <div className="mb-3 space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar # ticket, nombre, teléfono o CI..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("GRID")}
              className={`rounded-lg p-2 ${
                viewMode === "GRID"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500"
              }`}
              title="Vista grilla"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={`rounded-lg p-2 ${
                viewMode === "LIST"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500"
              }`}
              title="Lista de vendidos"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        {viewMode === "GRID" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(
                [
                  { key: "ALL", label: "Todos" },
                  { key: "AVAILABLE", label: "Libres" },
                  { key: "SOLD", label: "Vendidos" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    filter === item.key
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {!normalizedSearch && totalBlocks > 1 && (
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {Array.from({ length: totalBlocks }, (_, idx) => {
                  const start = idx * BLOCK_SIZE + 1;
                  const end = Math.min(raffle.totalTickets, (idx + 1) * BLOCK_SIZE);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveBlock(idx)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        activeBlock === idx
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {start}-{end}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Grilla de Tickets o Lista de Vendidos */}
      {viewMode === "GRID" ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="mb-2.5 text-xs text-slate-500">
            Toca cualquier número para vender, editar o ver los datos del comprador.
          </p>

          {gridNumbers.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              No se encontraron números con ese filtro.
            </p>
          ) : (
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 md:grid-cols-10">
              {gridNumbers.map((num) => {
                const ticket = ticketMap.get(num);
                const formatted = formatTicketNumber(num, raffle.totalTickets);
                const firstName = ticket?.buyerName.split(" ")[0];
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedTicketNum(num)}
                    className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition active:scale-95 ${
                      ticket
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                        : "border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40"
                    }`}
                  >
                    <span className="text-sm font-extrabold leading-none">
                      {formatted}
                    </span>
                    <span
                      className={`mt-1 w-full truncate text-[10px] leading-none ${
                        ticket ? "font-medium text-emerald-700" : "text-slate-400"
                      }`}
                    >
                      {ticket ? firstName : "Libre"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              Tickets vendidos ({filteredSoldTickets.length})
            </h2>
            <button
              type="button"
              onClick={() => exportRaffleToExcel(raffle, tickets, true)}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Exportar tabla completa (con libres)
            </button>
          </div>

          {filteredSoldTickets.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Aún no hay tickets vendidos que coincidan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredSoldTickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTicketNum(t.ticketNumber)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 rounded-xl bg-emerald-100 px-2.5 py-1.5 text-sm font-extrabold text-emerald-800">
                      #{formatTicketNumber(t.ticketNumber, raffle.totalTickets)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {t.buyerName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        Tel: {t.buyerPhone}
                        {t.buyerCi ? ` • CI: ${t.buyerCi}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="hidden shrink-0 text-right text-[11px] text-slate-400 sm:block">
                    <p>{t.soldByName || ""}</p>
                    <p>{formatDateTime(t.soldAt)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modales */}
      {selectedTicketNum !== null && (
        <TicketModal
          raffle={raffle}
          ticketNumber={selectedTicketNum}
          existingTicket={ticketMap.get(selectedTicketNum) ?? null}
          onClose={() => setSelectedTicketNum(null)}
          onSaved={(saved) => {
            setTickets((prev) => {
              const filtered = prev.filter((t) => t.ticketNumber !== saved.ticketNumber);
              return [...filtered, saved].sort((a, b) => a.ticketNumber - b.ticketNumber);
            });
            setSelectedTicketNum(null);
          }}
          onReleased={(releasedNum) => {
            setTickets((prev) => prev.filter((t) => t.ticketNumber !== releasedNum));
            setSelectedTicketNum(null);
          }}
        />
      )}

      {showOrganizers && (
        <OrganizersModal
          raffleId={raffle.id}
          organizers={organizers}
          canManage={canManageSettings}
          onClose={() => setShowOrganizers(false)}
          onUpdated={(updated) => setOrganizers(updated)}
        />
      )}

      {showEditRaffle && (
        <RaffleFormModal
          initialRaffle={raffle}
          onClose={() => setShowEditRaffle(false)}
          onSaved={(updated) => {
            setRaffle(updated);
            setShowEditRaffle(false);
          }}
        />
      )}
    </AppShell>
  );
}
