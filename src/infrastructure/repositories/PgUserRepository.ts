import type { Pool } from "pg";
import type { User, UserRole } from "@/domain/entities/User";
import type {
  CreateUserInput,
  IUserRepository,
  UpdateUserInput,
} from "@/domain/repositories/IUserRepository";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: boolean;
  created_at: Date;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
  };
}

export class PgUserRepository implements IUserRepository {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<User | null> {
    const res = await this.pool.query<UserRow>(
      `SELECT id, name, email, password_hash, role, is_active, created_at
       FROM users WHERE id = $1 LIMIT 1`,
      [id]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const res = await this.pool.query<UserRow>(
      `SELECT id, name, email, password_hash, role, is_active, created_at
       FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [email]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  }

  async findAll(): Promise<User[]> {
    const res = await this.pool.query<UserRow>(
      `SELECT id, name, email, password_hash, role, is_active, created_at
       FROM users ORDER BY created_at DESC`
    );
    return res.rows.map(mapUser);
  }

  async searchActiveByQuery(query: string, limit = 15): Promise<User[]> {
    const pattern = `%${query}%`;
    const res = await this.pool.query<UserRow>(
      `SELECT id, name, email, password_hash, role, is_active, created_at
       FROM users
       WHERE is_active = TRUE
         AND (LOWER(name) LIKE LOWER($1) OR LOWER(email) LIKE LOWER($1))
       ORDER BY name ASC
       LIMIT $2`,
      [pattern, limit]
    );
    return res.rows.map(mapUser);
  }

  async create(input: CreateUserInput): Promise<User> {
    const res = await this.pool.query<UserRow>(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, LOWER($2), $3, $4)
       RETURNING id, name, email, password_hash, role, is_active, created_at`,
      [input.name, input.email, input.passwordHash, input.role]
    );
    return mapUser(res.rows[0]);
  }

  async update(id: string, input: UpdateUserInput): Promise<User | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (input.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(input.name);
    }
    if (input.role !== undefined) {
      fields.push(`role = $${idx++}`);
      values.push(input.role);
    }
    if (input.isActive !== undefined) {
      fields.push(`is_active = $${idx++}`);
      values.push(input.isActive);
    }
    if (input.passwordHash !== undefined) {
      fields.push(`password_hash = $${idx++}`);
      values.push(input.passwordHash);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const res = await this.pool.query<UserRow>(
      `UPDATE users SET ${fields.join(", ")}
       WHERE id = $${idx}
       RETURNING id, name, email, password_hash, role, is_active, created_at`,
      values
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  }
}
