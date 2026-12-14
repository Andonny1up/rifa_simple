import type { Ticket } from "../entities/Ticket";
import type { DrawWinner } from "../entities/DrawWinner";

export interface UpsertTicketInput {
  raffleId: string;
  ticketNumber: number;
  buyerName: string;
  buyerPhone: string;
  buyerCi: string | null;
  notes: string | null;
  soldByUserId: string;
}

export interface CreateDrawWinnerInput {
  raffleId: string;
  ticketNumber: number;
  buyerName: string;
  buyerPhone: string;
  buyerCi: string | null;
  prizeLabel: string | null;
  drawnByUserId: string;
}

export interface ITicketRepository {
  findByRaffleId(raffleId: string): Promise<Ticket[]>;
  findByRaffleAndNumber(raffleId: string, ticketNumber: number): Promise<Ticket | null>;
  getHighestSoldNumber(raffleId: string): Promise<number>;
  upsert(input: UpsertTicketInput): Promise<Ticket>;
  deleteByRaffleAndNumber(raffleId: string, ticketNumber: number): Promise<boolean>;
  listWinners(raffleId: string): Promise<DrawWinner[]>;
  recordWinner(input: CreateDrawWinnerInput): Promise<DrawWinner>;
  deleteWinner(raffleId: string, winnerId: string): Promise<boolean>;
}
