import type { Raffle, RaffleOrganizer, RaffleStatus } from "../entities/Raffle";

export interface CreateRaffleInput {
  slug: string;
  title: string;
  description: string | null;
  prize: string | null;
  ticketPrice: number;
  currency: string;
  totalTickets: number;
  drawDate: string | null;
  imageData: string | null;
  ownerId: string;
}

export interface UpdateRaffleInput {
  title?: string;
  description?: string | null;
  prize?: string | null;
  ticketPrice?: number;
  currency?: string;
  totalTickets?: number;
  drawDate?: string | null;
  imageData?: string | null;
  status?: RaffleStatus;
}

export interface IRaffleRepository {
  findById(id: string): Promise<Raffle | null>;
  findBySlug(slug: string): Promise<Raffle | null>;
  findAll(): Promise<Raffle[]>;
  findByUserId(userId: string): Promise<Raffle[]>;
  create(input: CreateRaffleInput): Promise<Raffle>;
  update(id: string, input: UpdateRaffleInput): Promise<Raffle | null>;
  delete(id: string): Promise<boolean>;
  listOrganizers(raffleId: string): Promise<RaffleOrganizer[]>;
  isOrganizer(raffleId: string, userId: string): Promise<boolean>;
  addOrganizer(raffleId: string, userId: string): Promise<void>;
  removeOrganizer(raffleId: string, userId: string): Promise<void>;
}
