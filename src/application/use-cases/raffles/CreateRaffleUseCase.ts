import crypto from "crypto";
import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import {
  generateRaffleSlug,
  isValidImageDataUrl,
  MAX_TOTAL_TICKETS,
  MIN_TOTAL_TICKETS,
  type Raffle,
} from "@/domain/entities/Raffle";
import { ValidationError } from "@/domain/errors/DomainError";

export interface CreateRaffleUseCaseInput {
  ownerId: string;
  title: string;
  description?: string | null;
  prize?: string | null;
  ticketPrice?: number;
  currency?: string;
  totalTickets: number;
  drawDate?: string | null;
  imageData?: string | null;
}

export class CreateRaffleUseCase {
  constructor(private readonly raffleRepo: IRaffleRepository) {}

  async execute(input: CreateRaffleUseCaseInput): Promise<Raffle> {
    const title = input.title.trim();
    if (title.length < 3) {
      throw new ValidationError("El título de la rifa debe tener al menos 3 caracteres");
    }

    const totalTickets = Math.floor(Number(input.totalTickets));
    if (
      !Number.isFinite(totalTickets) ||
      totalTickets < MIN_TOTAL_TICKETS ||
      totalTickets > MAX_TOTAL_TICKETS
    ) {
      throw new ValidationError(
        `La cantidad de números debe estar entre ${MIN_TOTAL_TICKETS} y ${MAX_TOTAL_TICKETS}`
      );
    }

    const ticketPrice = Number(input.ticketPrice ?? 0);
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      throw new ValidationError("El precio del ticket no puede ser negativo");
    }

    const imageData = input.imageData?.trim() || null;
    if (imageData && !isValidImageDataUrl(imageData)) {
      throw new ValidationError(
        "La imagen debe ser válida (JPG, PNG, WEBP o GIF) y pesar menos de 450 KB"
      );
    }

    const suffix = crypto.randomBytes(3).toString("hex");
    const slug = generateRaffleSlug(title, suffix);

    return this.raffleRepo.create({
      slug,
      title,
      description: input.description?.trim() || null,
      prize: input.prize?.trim() || null,
      ticketPrice,
      currency: (input.currency?.trim() || "Bs").slice(0, 10),
      totalTickets,
      drawDate: input.drawDate?.trim() || null,
      imageData,
      ownerId: input.ownerId,
    });
  }
}
