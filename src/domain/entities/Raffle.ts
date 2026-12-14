export type RaffleStatus = "ACTIVE" | "DRAWN" | "CLOSED";

export interface Raffle {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  prize: string | null;
  ticketPrice: number;
  currency: string;
  totalTickets: number;
  drawDate: string | null;
  imageData: string | null;
  status: RaffleStatus;
  ownerId: string;
  ownerName?: string;
  soldCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RaffleOrganizer {
  raffleId: string;
  userId: string;
  userName: string;
  userEmail: string;
  isOwner: boolean;
  addedAt: Date;
}

export const MIN_TOTAL_TICKETS = 10;
export const MAX_TOTAL_TICKETS = 10000;
export const MAX_IMAGE_BASE64_LENGTH = 600_000;

export function isValidImageDataUrl(value: string): boolean {
  return (
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value) &&
    value.length <= MAX_IMAGE_BASE64_LENGTH
  );
}

export function generateRaffleSlug(title: string, randomSuffix: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `${base || "rifa"}-${randomSuffix}`;
}
