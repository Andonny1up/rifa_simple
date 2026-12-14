import type { Pool } from "pg";
import type { Raffle, RaffleOrganizer, RaffleStatus } from "@/domain/entities/Raffle";
import type {
  CreateRaffleInput,
  IRaffleRepository,
  UpdateRaffleInput,
} from "@/domain/repositories/IRaffleRepository";

interface RaffleRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  prize: string | null;
  ticket_price: string | number;
  currency: string;
  total_tickets: number;
  draw_date: string | null;
  image_data: string | null;
  status: RaffleStatus;
  owner_id: string;
  owner_name?: string;
  sold_count?: string | number;
  created_at: Date;
  updated_at: Date;
}

interface OrganizerRow {
  raffle_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  is_owner: boolean;
  added_at: Date;
}

function mapRaffle(row: RaffleRow): Raffle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    prize: row.prize,
    ticketPrice: Number(row.ticket_price ?? 0),
    currency: row.currency,
    totalTickets: Number(row.total_tickets),
    drawDate: row.draw_date,
    imageData: row.image_data ?? null,
    status: row.status,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    soldCount: row.sold_count !== undefined ? Number(row.sold_count) : undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export class PgRaffleRepository implements IRaffleRepository {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<Raffle | null> {
    const res = await this.pool.query<RaffleRow>(
      `SELECT r.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM tickets t WHERE t.raffle_id = r.id) AS sold_count
       FROM raffles r
       JOIN users u ON u.id = r.owner_id
       WHERE r.id = $1
       LIMIT 1`,
      [id]
    );
    return res.rows[0] ? mapRaffle(res.rows[0]) : null;
  }

  async findBySlug(slug: string): Promise<Raffle | null> {
    const res = await this.pool.query<RaffleRow>(
      `SELECT r.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM tickets t WHERE t.raffle_id = r.id) AS sold_count
       FROM raffles r
       JOIN users u ON u.id = r.owner_id
       WHERE r.slug = $1
       LIMIT 1`,
      [slug]
    );
    return res.rows[0] ? mapRaffle(res.rows[0]) : null;
  }

  async findAll(): Promise<Raffle[]> {
    const res = await this.pool.query<RaffleRow>(
      `SELECT r.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM tickets t WHERE t.raffle_id = r.id) AS sold_count
       FROM raffles r
       JOIN users u ON u.id = r.owner_id
       ORDER BY r.created_at DESC`
    );
    return res.rows.map(mapRaffle);
  }

  async findByUserId(userId: string): Promise<Raffle[]> {
    const res = await this.pool.query<RaffleRow>(
      `SELECT DISTINCT r.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM tickets t WHERE t.raffle_id = r.id) AS sold_count
       FROM raffles r
       JOIN users u ON u.id = r.owner_id
       LEFT JOIN raffle_organizers ro ON ro.raffle_id = r.id
       WHERE r.owner_id = $1 OR ro.user_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );
    return res.rows.map(mapRaffle);
  }

  async create(input: CreateRaffleInput): Promise<Raffle> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query<RaffleRow>(
        `INSERT INTO raffles (
          slug, title, description, prize, ticket_price, currency, total_tickets, draw_date, image_data, owner_id
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          input.slug,
          input.title,
          input.description,
          input.prize,
          input.ticketPrice,
          input.currency,
          input.totalTickets,
          input.drawDate,
          input.imageData,
          input.ownerId,
        ]
      );
      const raffle = res.rows[0];

      await client.query(
        `INSERT INTO raffle_organizers (raffle_id, user_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [raffle.id, input.ownerId]
      );

      await client.query("COMMIT");
      return mapRaffle({ ...raffle, sold_count: 0 });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: string, input: UpdateRaffleInput): Promise<Raffle | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (input.title !== undefined) {
      fields.push(`title = $${idx++}`);
      values.push(input.title);
    }
    if (input.description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(input.description);
    }
    if (input.prize !== undefined) {
      fields.push(`prize = $${idx++}`);
      values.push(input.prize);
    }
    if (input.ticketPrice !== undefined) {
      fields.push(`ticket_price = $${idx++}`);
      values.push(input.ticketPrice);
    }
    if (input.currency !== undefined) {
      fields.push(`currency = $${idx++}`);
      values.push(input.currency);
    }
    if (input.totalTickets !== undefined) {
      fields.push(`total_tickets = $${idx++}`);
      values.push(input.totalTickets);
    }
    if (input.drawDate !== undefined) {
      fields.push(`draw_date = $${idx++}`);
      values.push(input.drawDate);
    }
    if (input.imageData !== undefined) {
      fields.push(`image_data = $${idx++}`);
      values.push(input.imageData);
    }
    if (input.status !== undefined) {
      fields.push(`status = $${idx++}`);
      values.push(input.status);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const res = await this.pool.query<RaffleRow>(
      `UPDATE raffles SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (!res.rows[0]) return null;
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.pool.query(`DELETE FROM raffles WHERE id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }

  async listOrganizers(raffleId: string): Promise<RaffleOrganizer[]> {
    const res = await this.pool.query<OrganizerRow>(
      `SELECT ro.raffle_id, ro.user_id, u.name AS user_name, u.email AS user_email,
              (r.owner_id = ro.user_id) AS is_owner, ro.added_at
       FROM raffle_organizers ro
       JOIN users u ON u.id = ro.user_id
       JOIN raffles r ON r.id = ro.raffle_id
       WHERE ro.raffle_id = $1
       ORDER BY (r.owner_id = ro.user_id) DESC, ro.added_at ASC`,
      [raffleId]
    );
    return res.rows.map((row) => ({
      raffleId: row.raffle_id,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: row.user_email,
      isOwner: Boolean(row.is_owner),
      addedAt: new Date(row.added_at),
    }));
  }

  async isOrganizer(raffleId: string, userId: string): Promise<boolean> {
    const res = await this.pool.query(
      `SELECT 1 FROM raffle_organizers WHERE raffle_id = $1 AND user_id = $2 LIMIT 1`,
      [raffleId, userId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async addOrganizer(raffleId: string, userId: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO raffle_organizers (raffle_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (raffle_id, user_id) DO NOTHING`,
      [raffleId, userId]
    );
  }

  async removeOrganizer(raffleId: string, userId: string): Promise<void> {
    await this.pool.query(
      `DELETE FROM raffle_organizers WHERE raffle_id = $1 AND user_id = $2`,
      [raffleId, userId]
    );
  }
}
