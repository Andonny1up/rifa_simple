import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Raffle } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import { formatCurrency, formatDateTime, formatTicketNumber } from "./formatters";

export function exportRaffleToPdf(raffle: Raffle, tickets: Ticket[]) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const sorted = [...tickets].sort((a, b) => a.ticketNumber - b.ticketNumber);

  doc.setFontSize(16);
  doc.setTextColor(30, 27, 75);
  doc.text(raffle.title, 14, 16);

  doc.setFontSize(9.5);
  doc.setTextColor(90, 95, 110);
  const subtitleParts = [
    `Vendidos: ${sorted.length} / ${raffle.totalTickets}`,
    raffle.ticketPrice > 0
      ? `Total: ${formatCurrency(sorted.length * raffle.ticketPrice, raffle.currency)}`
      : null,
    raffle.prize ? `Premio: ${raffle.prize}` : null,
    `Generado: ${formatDateTime(new Date())}`,
  ].filter(Boolean);
  doc.text(subtitleParts.join("  •  "), 14, 22);

  autoTable(doc, {
    startY: 27,
    head: [["#", "Nombre Completo", "Teléfono", "CI", "Vendedor", "Fecha"]],
    body: sorted.map((t) => [
      `#${formatTicketNumber(t.ticketNumber, raffle.totalTickets)}`,
      t.buyerName,
      t.buyerPhone,
      t.buyerCi || "-",
      t.soldByName || "-",
      formatDateTime(t.soldAt),
    ]),
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
    },
    headStyles: {
      fillColor: [67, 56, 202],
      textColor: 255,
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 16, fontStyle: "bold" },
      1: { cellWidth: 52 },
      2: { cellWidth: 28 },
      3: { cellWidth: 24 },
      4: { cellWidth: 32 },
      5: { cellWidth: 30 },
    },
  });

  doc.save(`${raffle.slug || "rifa"}-vendidos.pdf`);
}
