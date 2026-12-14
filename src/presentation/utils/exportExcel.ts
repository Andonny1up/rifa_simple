import * as XLSX from "xlsx";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import { formatDateTime, formatTicketNumber } from "./formatters";

export function exportRaffleToExcel(
  raffle: Raffle,
  tickets: Ticket[],
  includeUnsold = false
) {
  const ticketMap = new Map<number, Ticket>();
  for (const t of tickets) {
    ticketMap.set(t.ticketNumber, t);
  }

  const rows: Record<string, string | number>[] = [];

  if (includeUnsold) {
    for (let num = 1; num <= raffle.totalTickets; num++) {
      const t = ticketMap.get(num);
      rows.push({
        "N° Ticket": formatTicketNumber(num, raffle.totalTickets),
        Estado: t ? "VENDIDO" : "DISPONIBLE",
        "Nombre Completo": t?.buyerName ?? "",
        Teléfono: t?.buyerPhone ?? "",
        "CI / Identificación": t?.buyerCi ?? "",
        "Vendido por": t?.soldByName ?? "",
        "Fecha de Venta": t ? formatDateTime(t.soldAt) : "",
        Notas: t?.notes ?? "",
      });
    }
  } else {
    const sorted = [...tickets].sort((a, b) => a.ticketNumber - b.ticketNumber);
    for (const t of sorted) {
      rows.push({
        "N° Ticket": formatTicketNumber(t.ticketNumber, raffle.totalTickets),
        "Nombre Completo": t.buyerName,
        Teléfono: t.buyerPhone,
        "CI / Identificación": t.buyerCi ?? "",
        "Vendido por": t.soldByName ?? "",
        "Fecha de Venta": formatDateTime(t.soldAt),
        Notas: t.notes ?? "",
      });
    }
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 12 },
    ...(includeUnsold ? [{ wch: 13 }] : []),
    { wch: 28 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 24 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, includeUnsold ? "Todos los Tickets" : "Vendidos");

  const summaryRows = [
    { Campo: "Rifa", Valor: raffle.title },
    { Campo: "Premio", Valor: raffle.prize ?? "-" },
    { Campo: "Total de números", Valor: raffle.totalTickets },
    { Campo: "Vendidos", Valor: tickets.length },
    { Campo: "Disponibles", Valor: raffle.totalTickets - tickets.length },
    {
      Campo: "Recaudación estimada",
      Valor:
        raffle.ticketPrice > 0
          ? `${raffle.currency} ${(tickets.length * raffle.ticketPrice).toFixed(2)}`
          : "-",
    },
    { Campo: "Exportado el", Valor: formatDateTime(new Date()) },
  ];
  const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
  summaryWs["!cols"] = [{ wch: 22 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, "Resumen");

  const safeName = raffle.slug || "rifa";
  XLSX.writeFile(wb, `${safeName}-${includeUnsold ? "todos" : "vendidos"}.xlsx`);
}
