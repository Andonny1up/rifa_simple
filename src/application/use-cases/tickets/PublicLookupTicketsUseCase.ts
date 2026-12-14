import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import { toPublicTicketView, type PublicTicketView } from "@/domain/entities/Ticket";
import { NotFoundError } from "@/domain/errors/DomainError";

export interface PublicRaffleLookupResult {
  raffle: {
    slug: string;
    title: string;
    description: string | null;
    prize: string | null;
    ticketPrice: number;
    currency: string;
    totalTickets: number;
    drawDate: string | null;
    imageData: string | null;
    status: string;
    soldCount: number;
  };
  soldNumbers: number[];
  matchedTickets: PublicTicketView[];
  winners: {
    ticketNumber: number;
    buyerName: string;
    prizeLabel: string | null;
    drawnAt: Date;
  }[];
}

export class PublicLookupTicketsUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(slug: string, query?: string): Promise<PublicRaffleLookupResult> {
    const raffle = await this.raffleRepo.findBySlug(slug.trim());
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    const [tickets, winners] = await Promise.all([
      this.ticketRepo.findByRaffleId(raffle.id),
      this.ticketRepo.listWinners(raffle.id),
    ]);

    const normalizedQuery = query?.trim().toLowerCase() ?? "";
    let matchedTickets: PublicTicketView[] = [];

    if (normalizedQuery) {
      const numericQuery = /^\d+$/.test(normalizedQuery) ? Number(normalizedQuery) : null;
      matchedTickets = tickets
        .filter((t) => {
          if (numericQuery !== null && t.ticketNumber === numericQuery) return true;
          if (t.buyerName.toLowerCase().includes(normalizedQuery)) return true;
          if (t.buyerPhone.replace(/\D/g, "").includes(normalizedQuery.replace(/\D/g, "")) && normalizedQuery.replace(/\D/g, "").length >= 4) {
            return true;
          }
          if (t.buyerCi && t.buyerCi.toLowerCase().includes(normalizedQuery)) return true;
          return false;
        })
        .slice(0, 50)
        .map(toPublicTicketView);
    }

    return {
      raffle: {
        slug: raffle.slug,
        title: raffle.title,
        description: raffle.description,
        prize: raffle.prize,
        ticketPrice: raffle.ticketPrice,
        currency: raffle.currency,
        totalTickets: raffle.totalTickets,
        drawDate: raffle.drawDate,
        imageData: raffle.imageData,
        status: raffle.status,
        soldCount: tickets.length,
      },
      soldNumbers: tickets.map((t) => t.ticketNumber),
      matchedTickets,
      winners: winners.map((w) => ({
        ticketNumber: w.ticketNumber,
        buyerName: w.buyerName,
        prizeLabel: w.prizeLabel,
        drawnAt: w.drawnAt,
      })),
    };
  }
}
