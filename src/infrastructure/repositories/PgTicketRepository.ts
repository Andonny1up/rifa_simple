import type { Pool } from "pg";
import type { Ticket } from "@/domain/entities/Ticket";
import type { DrawWinner } from "@/domain/entities/DrawWinner";
import type {
  CreateDrawWinnerInput,
  ITicketRepository,
  UpsertTicketInput,
} from "@/domain/repositories/ITicketRepository";

interface TicketRow {
  id: string;
  raffle_id: string;
  ticket_number: number;
  buyer_name: string;
  buyer_phone: string;
  buyer_ci: string | null;
  notes: string | null;
  sold_by_user_id: string | null;
  sold_by_name: string | null;
  sold_at: Date;
  updated_at: Date;
}

interface WinnerRow {
  id: string;
  raffle_id: string;
  ticket_number: number;
  buyer_name: string;
  buyer_phone: string;
  buyer_ci: string | null;
  prize_label: string | null;
  drawn_by_user_id: string | null;
  drawn_by_name: string | null;
  drawn_at: Date;
}

function mapTicket(row: TicketRow): Ticket {
  return {
    id: row.id,
    raffleId: row.raffle_id,
    ticketNumber: Number(row.ticket_number),
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    buyerCi: row.buyer_ci,
    notes: row.notes,
    soldByUserId: row.sold_by_user_id,
    soldByName: row.sold_by_name,
    soldAt: new Date(row.sold_at),
    updatedAt: new Date(row.updated_at),
  };
}

function mapWinner(row: WinnerRow): DrawWinner {
  return {
    id: row.id,
    raffleId: row.raffle_id,
    ticketNumber: Number(row.ticket_number),
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    buyerCi: row.buyer_ci,
    prizeLabel: row.prize_label,
    drawnByUserId: row.drawn_by_user_id,
    drawnByName: row.drawn_by_name,
    drawnAt: new Date(row.drawn_at),
  };
}

export class PgTicketRepository implements ITicketRepository {
  constructor(private readonly pool: Pool) {}

  async findByRaffleId(raffleId: string): Promise<Ticket[]> {
    const res = await this.pool.query<TicketRow>(
      `SELECT t.*, u.name AS sold_by_name
       FROM tickets t
       LEFT JOIN users u ON u.id = t.sold_by_user_id
       WHERE t.raffle_id = $1
       ORDER BY t.ticket_number ASC`,
      [raffleId]
    );
    return res.rows.map(mapTicket);
  }

  async findByRaffleAndNumber(raffleId: string, ticketNumber: number): Promise<Ticket | null> {
    const res = await this.pool.query<TicketRow>(
      `SELECT t.*, u.name AS sold_by_name
       FROM tickets t
       LEFT JOIN users u ON u.id = t.sold_by_user_id
       WHERE t.raffle_id = $1 AND t.ticket_number = $2
       LIMIT 1`,
      [raffleId, ticketNumber]
    );
    return res.rows[0] ? mapTicket(res.rows[0]) : null;
  }

  async getHighestSoldNumber(raffleId: string): Promise<number> {
    const res = await this.pool.query<{ max_num: number | null }>(
      `SELECT MAX(ticket_number) AS max_num FROM tickets WHERE raffle_id = $1`,
      [raffleId]
    );
    return Number(res.rows[0]?.max_num ?? 0);
  }

  async upsert(input: UpsertTicketInput): Promise<Ticket> {
    await this.pool.query(
      `INSERT INTO tickets (
         raffle_id, ticket_number, buyer_name, buyer_phone, buyer_ci, notes, sold_by_user_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (raffle_id, ticket_number)
       DO UPDATE SET
         buyer_name = EXCLUDED.buyer_name,
         buyer_phone = EXCLUDED.buyer_phone,
         buyer_ci = EXCLUDED.buyer_ci,
         notes = EXCLUDED.notes,
         sold_by_user_id = EXCLUDED.sold_by_user_id,
         updated_at = NOW()`,
      [
        input.raffleId,
        input.ticketNumber,
        input.buyerName,
        input.buyerPhone,
        input.buyerCi,
        input.notes,
        input.soldByUserId,
      ]
    );

    const saved = await this.findByRaffleAndNumber(input.raffleId, input.ticketNumber);
    if (!saved) {
      throw new Error("No se pudo recuperar el ticket guardado");
    }
    return saved;
  }

  async deleteByRaffleAndNumber(raffleId: string, ticketNumber: number): Promise<boolean> {
    const res = await this.pool.query(
      `DELETE FROM tickets WHERE raffle_id = $1 AND ticket_number = $2`,
      [raffleId, ticketNumber]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async listWinners(raffleId: string): Promise<DrawWinner[]> {
    const res = await this.pool.query<WinnerRow>(
      `SELECT w.*, u.name AS drawn_by_name
       FROM draw_winners w
       LEFT JOIN users u ON u.id = w.drawn_by_user_id
       WHERE w.raffle_id = $1
       ORDER BY w.drawn_at DESC`,
      [raffleId]
    );
    return res.rows.map(mapWinner);
  }

  async recordWinner(input: CreateDrawWinnerInput): Promise<DrawWinner> {
    const res = await this.pool.query<WinnerRow>(
      `INSERT INTO draw_winners (
         raffle_id, ticket_number, buyer_name, buyer_phone, buyer_ci, prize_label, drawn_by_user_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *, (SELECT name FROM users WHERE id = $7) AS drawn_by_name`,
      [
        input.raffleId,
        input.ticketNumber,
        input.buyerName,
        input.buyerPhone,
        input.buyerCi,
        input.prizeLabel,
        input.drawnByUserId,
      ]
    );
    return mapWinner(res.rows[0]);
  }

  async deleteWinner(raffleId: string, winnerId: string): Promise<boolean> {
    const res = await this.pool.query(
      `DELETE FROM draw_winners WHERE raffle_id = $1 AND id = $2`,
      [raffleId, winnerId]
    );
    return (res.rowCount ?? 0) > 0;
  }
}
