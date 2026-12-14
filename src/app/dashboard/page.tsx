"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Ticket,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  Award,
  Loader2,
  ChevronRight,
} from "lucide-react";
import type { PublicUser } from "@/domain/entities/User";
import type { Raffle } from "@/domain/entities/Raffle";
import { AppShell } from "@/presentation/components/AppShell";
import { RaffleFormModal } from "@/presentation/components/RaffleFormModal";
import { formatCurrency } from "@/presentation/utils/formatters";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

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

        const rafflesRes = await fetch("/api/raffles");
        if (rafflesRes.ok) {
          const rafflesData = await rafflesRes.json();
          setRaffles(rafflesData.raffles || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  function copyPublicLink(slug: string) {
    const url = `${window.location.origin}/consulta/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <AppShell user={user}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {user.role === "ADMIN" ? "Todas las Rifas" : "Mis Rifas"}
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Crea una rifa solidaria o toca una para vender tickets
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva Rifa</span>
        </button>
      </div>

      {raffles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Aún no tienes rifas creadas
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
            Crea tu primera rifa solidaria, define cuántos números tendrá y empieza a registrar ventas.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Crear primera rifa
          </button>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {raffles.map((raffle) => {
            const sold = raffle.soldCount ?? 0;
            const pct = Math.min(
              100,
              Math.round((sold / Math.max(1, raffle.totalTickets)) * 100)
            );
            return (
              <div
                key={raffle.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div>
                  <div className="mb-2 flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {raffle.imageData && (
                        <Link
                          href={`/rifas/${raffle.id}`}
                          className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={raffle.imageData}
                            alt={raffle.title}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                      )}
                      <Link
                        href={`/rifas/${raffle.id}`}
                        className="truncate text-base font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {raffle.title}
                      </Link>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        raffle.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-700"
                          : raffle.status === "DRAWN"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {raffle.status === "ACTIVE"
                        ? "Activa"
                        : raffle.status === "DRAWN"
                          ? "Sorteada"
                          : "Cerrada"}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-500">
                    {raffle.prize && (
                      <p className="flex items-center gap-1.5 truncate">
                        <Award className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span className="truncate">{raffle.prize}</span>
                      </p>
                    )}
                    {raffle.drawDate && (
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>Sorteo: {raffle.drawDate}</span>
                      </p>
                    )}
                  </div>

                  {/* Barra de progreso */}
                  <div className="mt-3.5">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {sold} / {raffle.totalTickets} vendidos
                      </span>
                      <span className="font-bold text-indigo-600">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {raffle.ticketPrice > 0 && (
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Precio: {formatCurrency(raffle.ticketPrice, raffle.currency)} •
                        Recaudado:{" "}
                        <strong className="text-slate-700">
                          {formatCurrency(sold * raffle.ticketPrice, raffle.currency)}
                        </strong>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/rifas/${raffle.id}`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-50 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    Administrar
                    <ChevronRight className="h-4 w-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => copyPublicLink(raffle.slug)}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    title="Copiar enlace público de consulta"
                  >
                    {copiedSlug === raffle.slug ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Link</span>
                      </>
                    )}
                  </button>

                  <Link
                    href={`/consulta/${raffle.slug}`}
                    target="_blank"
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    title="Abrir consulta pública"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <RaffleFormModal
          onClose={() => setShowCreateModal(false)}
          onSaved={(created) => {
            setShowCreateModal(false);
            router.push(`/rifas/${created.id}`);
          }}
        />
      )}
    </AppShell>
  );
}
