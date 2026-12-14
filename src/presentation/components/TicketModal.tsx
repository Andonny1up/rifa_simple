"use client";

import { useState } from "react";
import { X, Loader2, Trash2, MessageCircle, CheckCircle2 } from "lucide-react";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import { formatDateTime, formatTicketNumber } from "@/presentation/utils/formatters";

interface TicketModalProps {
  raffle: Raffle;
  ticketNumber: number;
  existingTicket: Ticket | null;
  onClose: () => void;
  onSaved: (ticket: Ticket) => void;
  onReleased: (ticketNumber: number) => void;
}

export function TicketModal({
  raffle,
  ticketNumber,
  existingTicket,
  onClose,
  onSaved,
  onReleased,
}: TicketModalProps) {
  const [buyerName, setBuyerName] = useState(existingTicket?.buyerName ?? "");
  const [buyerPhone, setBuyerPhone] = useState(existingTicket?.buyerPhone ?? "");
  const [buyerCi, setBuyerCi] = useState(existingTicket?.buyerCi ?? "");
  const [notes, setNotes] = useState(existingTicket?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formattedNum = formatTicketNumber(ticketNumber, raffle.totalTickets);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/raffles/${raffle.id}/tickets/${ticketNumber}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName,
          buyerPhone,
          buyerCi: buyerCi.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el ticket");
        return;
      }
      onSaved(data.ticket);
    } catch {
      setError("Error de conexión al guardar");
    } finally {
      setSaving(false);
    }
  }

  async function handleRelease() {
    if (!confirm(`¿Liberar el ticket #${formattedNum} y borrar los datos del comprador?`)) {
      return;
    }
    setError(null);
    setReleasing(true);

    try {
      const res = await fetch(`/api/raffles/${raffle.id}/tickets/${ticketNumber}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo liberar el ticket");
        return;
      }
      onReleased(ticketNumber);
    } catch {
      setError("Error de conexión al liberar");
    } finally {
      setReleasing(false);
    }
  }

  function openWhatsAppReceipt() {
    const cleanPhone = buyerPhone.replace(/\D/g, "");
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const publicUrl = `${origin}/consulta/${raffle.slug}?q=${ticketNumber}`;
    const text = [
      `Hola ${buyerName}! 🙌`,
      `Confirmamos tu ticket *#${formattedNum}* para la rifa *${raffle.title}*.`,
      raffle.prize ? `Premio: ${raffle.prize}` : null,
      raffle.drawDate ? `Fecha de sorteo: ${raffle.drawDate}` : null,
      `Puedes consultar tu ticket aquí: ${publicUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-xl px-3 py-1.5 text-lg font-extrabold tracking-tight ${
                existingTicket
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-indigo-100 text-indigo-800"
              }`}
            >
              #{formattedNum}
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {existingTicket ? "Ticket Vendido" : "Vender Ticket"}
              </h2>
              {existingTicket && (
                <p className="text-xs text-slate-500">
                  {existingTicket.soldByName
                    ? `Por ${existingTicket.soldByName} • `
                    : ""}
                  {formatDateTime(existingTicket.soldAt)}
                </p>
              )}
            </div>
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
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nombre completo *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Ej. María Fernanda López"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Número de teléfono *
            </label>
            <input
              type="tel"
              required
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Ej. 71234567"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              CI / N° de Identificación (opcional)
            </label>
            <input
              type="text"
              value={buyerCi}
              onChange={(e) => setBuyerCi(e.target.value)}
              placeholder="Ej. 8451234 LP"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nota (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Pagado por QR / Efectivo"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {existingTicket ? "Actualizar Ticket" : "Registrar Venta"}
          </button>

          {existingTicket && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={openWhatsAppReceipt}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </button>

              <button
                type="button"
                disabled={releasing}
                onClick={handleRelease}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
              >
                {releasing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Liberar #
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
