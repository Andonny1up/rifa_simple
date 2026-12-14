"use client";

import { useState } from "react";
import { X, Loader2, ImagePlus, Trash2 } from "lucide-react";
import type { Raffle, RaffleStatus } from "@/domain/entities/Raffle";
import { compressImageToBase64 } from "@/presentation/utils/imageCompress";

interface RaffleFormModalProps {
  initialRaffle?: Raffle | null;
  onClose: () => void;
  onSaved: (raffle: Raffle) => void;
}

export function RaffleFormModal({
  initialRaffle,
  onClose,
  onSaved,
}: RaffleFormModalProps) {
  const isEditing = Boolean(initialRaffle);
  const [title, setTitle] = useState(initialRaffle?.title ?? "");
  const [prize, setPrize] = useState(initialRaffle?.prize ?? "");
  const [description, setDescription] = useState(initialRaffle?.description ?? "");
  const [totalTickets, setTotalTickets] = useState(
    String(initialRaffle?.totalTickets ?? 500)
  );
  const [ticketPrice, setTicketPrice] = useState(
    String(initialRaffle?.ticketPrice ?? 10)
  );
  const [currency, setCurrency] = useState(initialRaffle?.currency ?? "Bs");
  const [drawDate, setDrawDate] = useState(initialRaffle?.drawDate ?? "");
  const [imageData, setImageData] = useState<string | null>(
    initialRaffle?.imageData ?? null
  );
  const [compressingImg, setCompressingImg] = useState(false);
  const [status, setStatus] = useState<RaffleStatus>(initialRaffle?.status ?? "ACTIVE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressingImg(true);
    try {
      const base64 = await compressImageToBase64(file);
      setImageData(base64);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la imagen");
    } finally {
      setCompressingImg(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const endpoint = isEditing
        ? `/api/raffles/${initialRaffle!.id}`
        : "/api/raffles";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          prize: prize || null,
          description: description || null,
          totalTickets: Number(totalTickets),
          ticketPrice: Number(ticketPrice || 0),
          currency,
          drawDate: drawDate || null,
          imageData,
          ...(isEditing ? { status } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar la rifa");
        return;
      }

      onSaved(data.raffle);
    } catch {
      setError("Error de conexión al guardar la rifa");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? "Editar Rifa" : "Nueva Rifa Solidaria"}
          </h2>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Imagen identificativa de la rifa (Base64 comprimida) */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Imagen de la rifa (opcional)
            </label>
            <div className="flex items-center gap-3">
              {imageData ? (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageData}
                    alt="Vista previa de la rifa"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-slate-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}

              <div className="flex flex-1 flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                  {compressingImg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>{imageData ? "Cambiar foto" : "Subir foto"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {imageData && (
                  <button
                    type="button"
                    onClick={() => setImageData(null)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar
                  </button>
                )}
                <p className="w-full text-[11px] text-slate-400">
                  Se comprime automáticamente para cargar rápido en móvil.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nombre de la rifa *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Rifa Solidaria Pro Salud"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Cantidad de números *
              </label>
              <input
                type="number"
                required
                min={10}
                max={10000}
                value={totalTickets}
                onChange={(e) => setTotalTickets(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Fecha de sorteo
              </label>
              <input
                type="text"
                value={drawDate}
                onChange={(e) => setDrawDate(e.target.value)}
                placeholder="Ej. 20 Dic 2026"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Precio por ticket (opcional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Moneda
              </label>
              <input
                type="text"
                maxLength={10}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="Bs / $"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Premio(s)
            </label>
            <input
              type="text"
              value={prize}
              onChange={(e) => setPrize(e.target.value)}
              placeholder="Ej. Canasta familiar + Smart TV"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Descripción / causa solidaria
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve información para mostrar en la consulta pública..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {isEditing && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Estado
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RaffleStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                <option value="ACTIVE">Activa (En venta)</option>
                <option value="DRAWN">Sorteada</option>
                <option value="CLOSED">Cerrada</option>
              </select>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Guardar cambios" : "Crear Rifa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
