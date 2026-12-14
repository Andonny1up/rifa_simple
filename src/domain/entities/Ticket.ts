export interface Ticket {
  id: string;
  raffleId: string;
  ticketNumber: number;
  buyerName: string;
  buyerPhone: string;
  buyerCi: string | null;
  notes: string | null;
  soldByUserId: string | null;
  soldByName: string | null;
  soldAt: Date;
  updatedAt: Date;
}

export interface PublicTicketView {
  ticketNumber: number;
  buyerName: string;
  buyerPhoneMasked: string;
  buyerCiMasked: string | null;
  soldAt: Date;
}

export function maskSensitiveValue(value: string): string {
  const clean = value.trim();
  if (clean.length <= 4) {
    return "*".repeat(clean.length);
  }
  const visibleEnd = clean.slice(-3);
  return `${"*".repeat(Math.min(clean.length - 3, 6))}${visibleEnd}`;
}

export function toPublicTicketView(ticket: Ticket): PublicTicketView {
  return {
    ticketNumber: ticket.ticketNumber,
    buyerName: ticket.buyerName,
    buyerPhoneMasked: maskSensitiveValue(ticket.buyerPhone),
    buyerCiMasked: ticket.buyerCi ? maskSensitiveValue(ticket.buyerCi) : null,
    soldAt: ticket.soldAt,
  };
}
