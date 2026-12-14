"use client";

import { useEffect, useState } from "react";
import { X, UserPlus, Trash2, Loader2, Crown, Search } from "lucide-react";
import type { RaffleOrganizer } from "@/domain/entities/Raffle";
import type { PublicUser } from "@/domain/entities/User";

interface OrganizersModalProps {
  raffleId: string;
  organizers: RaffleOrganizer[];
  canManage: boolean;
  onClose: () => void;
  onUpdated: (organizers: RaffleOrganizer[]) => void;
}

export function OrganizersModal({
  raffleId,
  organizers,
  canManage,
  onClose,
  onUpdated,
}: OrganizersModalProps) {
  const [email, setEmail] = useState("");
  const [suggestions, setSuggestions] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canManage) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(email.trim())}`);
        if (res.ok) {
          const data = await res.json();
          const currentIds = new Set(organizers.map((o) => o.userId));
          setSuggestions(
            (data.users as PublicUser[]).filter((u) => !currentIds.has(u.id))
          );
        }
      } catch {
        // Ignorar errores transitorios de autocompletado
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [email, organizers, canManage]);

  async function addOrganizer(targetEmail: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/raffles/${raffleId}/organizers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo agregar el organizador");
        return;
      }
      setEmail("");
      onUpdated(data.organizers);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }

  async function removeOrganizer(userId: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/raffles/${raffleId}/organizers/${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo quitar al organizador");
        return;
      }
      onUpdated(data.organizers);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Organizadores</h2>
            <p className="text-xs text-slate-500">
              Personas autorizadas para vender tickets y realizar sorteos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {canManage && (
          <div className="mb-4 space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) addOrganizer(email.trim());
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Buscar usuario o escribir correo..."
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !email.includes("@")}
                className="flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Agregar
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase text-slate-400">
                  Usuarios disponibles (toca para agregar)
                </p>
                {suggestions.slice(0, 6).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    disabled={loading}
                    onClick={() => addOrganizer(u.email)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{u.name}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </div>
                    <span className="rounded-md bg-indigo-50 px-2 py-1 font-semibold text-indigo-600">
                      + Agregar
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          {organizers.map((org) => (
            <div
              key={org.userId}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {org.userName}
                  </p>
                  {org.isOwner && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <Crown className="h-3 w-3" /> Creador
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500">{org.userEmail}</p>
              </div>

              {canManage && !org.isOwner && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => removeOrganizer(org.userId)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Quitar organizador"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
