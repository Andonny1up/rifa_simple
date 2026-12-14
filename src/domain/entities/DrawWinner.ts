export interface DrawWinner {
  id: string;
  raffleId: string;
  ticketNumber: number;
  buyerName: string;
  buyerPhone: string;
  buyerCi: string | null;
  prizeLabel: string | null;
  drawnByUserId: string | null;
  drawnByName?: string | null;
  drawnAt: Date;
}
