import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import {
  isValidImageDataUrl,
  MAX_TOTAL_TICKETS,
  MIN_TOTAL_TICKETS,
  type Raffle,
  type RaffleStatus,
} from "@/domain/entities/Raffle";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors/DomainError";

export interface UpdateRaffleUseCaseInput {
  actorId: string;
  actorRole: UserRole;
  raffleId: string;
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

export class UpdateRaffleUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(input: UpdateRaffleUseCaseInput): Promise<Raffle> {
    const raffle = await this.raffleRepo.findById(input.raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    if (input.actorRole !== "ADMIN" && raffle.ownerId !== input.actorId) {
      throw new ForbiddenError("Solo el creador de la rifa o un administrador puede editarla");
    }

    if (input.title !== undefined && input.title.trim().length < 3) {
      throw new ValidationError("El título debe tener al menos 3 caracteres");
    }

    if (input.ticketPrice !== undefined && (!Number.isFinite(input.ticketPrice) || input.ticketPrice < 0)) {
      throw new ValidationError("El precio del ticket no puede ser negativo");
    }

    let totalTickets: number | undefined;
    if (input.totalTickets !== undefined) {
      totalTickets = Math.floor(Number(input.totalTickets));
      if (
        !Number.isFinite(totalTickets) ||
        totalTickets < MIN_TOTAL_TICKETS ||
        totalTickets > MAX_TOTAL_TICKETS
      ) {
        throw new ValidationError(
          `La cantidad de números debe estar entre ${MIN_TOTAL_TICKETS} y ${MAX_TOTAL_TICKETS}`
        );
      }

      const highestSold = await this.ticketRepo.getHighestSoldNumber(raffle.id);
      if (totalTickets < highestSold) {
        throw new ValidationError(
          `No puedes reducir la cantidad a ${totalTickets} porque el ticket #${highestSold} ya está vendido`
        );
      }
    }

    let normalizedImageData: string | null | undefined = undefined;
    if (input.imageData !== undefined) {
      normalizedImageData = input.imageData?.trim() || null;
      if (normalizedImageData && !isValidImageDataUrl(normalizedImageData)) {
        throw new ValidationError(
          "La imagen debe ser válida (JPG, PNG, WEBP o GIF) y pesar menos de 450 KB"
        );
      }
    }

    const updated = await this.raffleRepo.update(raffle.id, {
      title: input.title?.trim(),
      description: input.description === undefined ? undefined : input.description?.trim() || null,
      prize: input.prize === undefined ? undefined : input.prize?.trim() || null,
      ticketPrice: input.ticketPrice,
      currency: input.currency?.trim().slice(0, 10),
      totalTickets,
      drawDate: input.drawDate === undefined ? undefined : input.drawDate?.trim() || null,
      imageData: normalizedImageData,
      status: input.status,
    });

    if (!updated) {
      throw new NotFoundError("Rifa no encontrada");
    }

    return updated;
  }
}
