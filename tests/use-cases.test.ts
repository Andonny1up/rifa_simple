import test from "node:test";
import assert from "node:assert/strict";
import { CreateRaffleUseCase } from "../src/application/use-cases/raffles/CreateRaffleUseCase";
import { UpdateRaffleUseCase } from "../src/application/use-cases/raffles/UpdateRaffleUseCase";
import { SellOrUpdateTicketUseCase } from "../src/application/use-cases/tickets/SellOrUpdateTicketUseCase";
import { PublicLookupTicketsUseCase } from "../src/application/use-cases/tickets/PublicLookupTicketsUseCase";
import { ManageOrganizersUseCase } from "../src/application/use-cases/raffles/ManageOrganizersUseCase";
import { CreateUserUseCase } from "../src/application/use-cases/users/CreateUserUseCase";
import { ScryptPasswordHasher } from "../src/infrastructure/security/ScryptPasswordHasher";
import type { Raffle, RaffleOrganizer } from "../src/domain/entities/Raffle";
import type { Ticket } from "../src/domain/entities/Ticket";
import type { DrawWinner } from "../src/domain/entities/DrawWinner";
import type { User } from "../src/domain/entities/User";
import type { IRaffleRepository } from "../src/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "../src/domain/repositories/ITicketRepository";
import type { IUserRepository } from "../src/domain/repositories/IUserRepository";

function createInMemoryRepos() {
  const users: User[] = [
    {
      id: "owner-1",
      name: "Ana Organizadora",
      email: "ana@test.com",
      passwordHash: "hash",
      role: "ORGANIZER",
      isActive: true,
      createdAt: new Date(),
    },
    {
      id: "collab-2",
      name: "Luis Colaborador",
      email: "luis@test.com",
      passwordHash: "hash",
      role: "ORGANIZER",
      isActive: true,
      createdAt: new Date(),
    },
  ];
  const raffles: Raffle[] = [];
  const organizers = new Map<string, Set<string>>();
  const tickets: Ticket[] = [];
  const winners: DrawWinner[] = [];

  const userRepo: IUserRepository = {
    async findById(id) {
      return users.find((u) => u.id === id) ?? null;
    },
    async findByEmail(email) {
      return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
    },
    async findAll() {
      return users;
    },
    async searchActiveByQuery(q) {
      return users.filter(
        (u) => u.isActive && (u.name.includes(q) || u.email.includes(q))
      );
    },
    async create(input) {
      const user: User = {
        id: `user-${users.length + 1}`,
        ...input,
        isActive: true,
        createdAt: new Date(),
      };
      users.push(user);
      return user;
    },
    async update(id, input) {
      const u = users.find((x) => x.id === id);
      if (!u) return null;
      Object.assign(u, input);
      return u;
    },
  };

  const raffleRepo: IRaffleRepository = {
    async findById(id) {
      return raffles.find((r) => r.id === id) ?? null;
    },
    async findBySlug(slug) {
      return raffles.find((r) => r.slug === slug) ?? null;
    },
    async findAll() {
      return raffles;
    },
    async findByUserId(userId) {
      return raffles.filter(
        (r) => r.ownerId === userId || organizers.get(r.id)?.has(userId)
      );
    },
    async create(input) {
      const raffle: Raffle = {
        id: `raffle-${raffles.length + 1}`,
        ...input,
        status: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      raffles.push(raffle);
      organizers.set(raffle.id, new Set([input.ownerId]));
      return raffle;
    },
    async update(id, input) {
      const r = raffles.find((x) => x.id === id);
      if (!r) return null;
      Object.assign(r, input, { updatedAt: new Date() });
      return r;
    },
    async delete(id) {
      const idx = raffles.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      raffles.splice(idx, 1);
      return true;
    },
    async listOrganizers(raffleId) {
      const ids = organizers.get(raffleId) ?? new Set<string>();
      const r = raffles.find((x) => x.id === raffleId);
      const result: RaffleOrganizer[] = [];
      for (const uid of ids) {
        const u = users.find((x) => x.id === uid);
        if (u) {
          result.push({
            raffleId,
            userId: u.id,
            userName: u.name,
            userEmail: u.email,
            isOwner: r?.ownerId === u.id,
            addedAt: new Date(),
          });
        }
      }
      return result;
    },
    async isOrganizer(raffleId, userId) {
      return organizers.get(raffleId)?.has(userId) ?? false;
    },
    async addOrganizer(raffleId, userId) {
      if (!organizers.has(raffleId)) organizers.set(raffleId, new Set());
      organizers.get(raffleId)!.add(userId);
    },
    async removeOrganizer(raffleId, userId) {
      organizers.get(raffleId)?.delete(userId);
    },
  };

  const ticketRepo: ITicketRepository = {
    async findByRaffleId(raffleId) {
      return tickets.filter((t) => t.raffleId === raffleId);
    },
    async findByRaffleAndNumber(raffleId, ticketNumber) {
      return (
        tickets.find(
          (t) => t.raffleId === raffleId && t.ticketNumber === ticketNumber
        ) ?? null
      );
    },
    async getHighestSoldNumber(raffleId) {
      return tickets
        .filter((t) => t.raffleId === raffleId)
        .reduce((max, t) => Math.max(max, t.ticketNumber), 0);
    },
    async upsert(input) {
      const existing = tickets.find(
        (t) =>
          t.raffleId === input.raffleId && t.ticketNumber === input.ticketNumber
      );
      if (existing) {
        Object.assign(existing, input, { updatedAt: new Date() });
        return existing;
      }
      const created: Ticket = {
        id: `ticket-${tickets.length + 1}`,
        ...input,
        soldByName:
          users.find((u) => u.id === input.soldByUserId)?.name ?? null,
        soldAt: new Date(),
        updatedAt: new Date(),
      };
      tickets.push(created);
      return created;
    },
    async deleteByRaffleAndNumber(raffleId, ticketNumber) {
      const idx = tickets.findIndex(
        (t) => t.raffleId === raffleId && t.ticketNumber === ticketNumber
      );
      if (idx === -1) return false;
      tickets.splice(idx, 1);
      return true;
    },
    async listWinners(raffleId) {
      return winners.filter((w) => w.raffleId === raffleId);
    },
    async recordWinner(input) {
      const w: DrawWinner = {
        id: `win-${winners.length + 1}`,
        ...input,
        drawnAt: new Date(),
      };
      winners.push(w);
      return w;
    },
    async deleteWinner(raffleId, winnerId) {
      const idx = winners.findIndex(
        (w) => w.raffleId === raffleId && w.id === winnerId
      );
      if (idx === -1) return false;
      winners.splice(idx, 1);
      return true;
    },
  };

  return { userRepo, raffleRepo, ticketRepo };
}

test("flujo completo de rifa: crear, agregar organizador, vender ticket, validar reducción y consulta pública", async () => {
  const { userRepo, raffleRepo, ticketRepo } = createInMemoryRepos();

  const createRaffle = new CreateRaffleUseCase(raffleRepo);
  const updateRaffle = new UpdateRaffleUseCase(raffleRepo, ticketRepo);
  const manageOrganizers = new ManageOrganizersUseCase(raffleRepo, userRepo);
  const sellTicket = new SellOrUpdateTicketUseCase(raffleRepo, ticketRepo);
  const publicLookup = new PublicLookupTicketsUseCase(raffleRepo, ticketRepo);

  const raffle = await createRaffle.execute({
    ownerId: "owner-1",
    title: "Todos por Darwin",
    prize: "Canasta Solidaria",
    totalTickets: 500,
    ticketPrice: 20,
    imageData: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  });

  assert.equal(raffle.totalTickets, 500);
  assert.ok(raffle.imageData?.startsWith("data:image/png;base64,"));

  await assert.rejects(
    createRaffle.execute({
      ownerId: "owner-1",
      title: "Rifa con imagen inválida",
      totalTickets: 100,
      imageData: "not-a-valid-base64-image",
    }),
    /imagen/i
  );

  // Colaborador aún no puede vender
  await assert.rejects(
    sellTicket.execute({
      raffleId: raffle.id,
      ticketNumber: 450,
      buyerName: "Pedro Quispe",
      buyerPhone: "71234567",
      actorId: "collab-2",
      actorRole: "ORGANIZER",
    }),
    /permiso/i
  );

  // Dueño agrega al colaborador
  const orgs = await manageOrganizers.addByEmail(
    raffle.id,
    "owner-1",
    "ORGANIZER",
    "luis@test.com"
  );
  assert.equal(orgs.length, 2);

  // Ahora el colaborador sí puede vender el ticket #450
  const sold = await sellTicket.execute({
    raffleId: raffle.id,
    ticketNumber: 450,
    buyerName: "Pedro Quispe",
    buyerPhone: "71234567",
    buyerCi: "8451234",
    actorId: "collab-2",
    actorRole: "ORGANIZER",
  });
  assert.equal(sold.ticketNumber, 450);

  // No se puede bajar totalTickets a 400 porque #450 ya está vendido
  await assert.rejects(
    updateRaffle.execute({
      actorId: "owner-1",
      actorRole: "ORGANIZER",
      raffleId: raffle.id,
      totalTickets: 400,
    }),
    /450/
  );

  // Consulta pública enmascara teléfono y CI
  const lookup = await publicLookup.execute(raffle.slug, "450");
  assert.equal(lookup.matchedTickets.length, 1);
  assert.equal(lookup.matchedTickets[0].buyerName, "Pedro Quispe");
  assert.equal(lookup.matchedTickets[0].buyerPhoneMasked, "*****567");
  assert.equal(lookup.matchedTickets[0].buyerCiMasked, "****234");
});

test("solo ADMIN puede crear usuarios y ScryptPasswordHasher verifica correctamente", async () => {
  const { userRepo } = createInMemoryRepos();
  const hasher = new ScryptPasswordHasher();
  const createUser = new CreateUserUseCase(userRepo, hasher);

  await assert.rejects(
    createUser.execute({
      actorRole: "ORGANIZER",
      name: "Intruso",
      email: "intruso@test.com",
      password: "Password123",
      role: "ORGANIZER",
    }),
    /administrador/i
  );

  const created = await createUser.execute({
    actorRole: "ADMIN",
    name: "Nuevo Org",
    email: "nuevo@test.com",
    password: "Password123",
    role: "ORGANIZER",
  });

  assert.equal(created.email, "nuevo@test.com");
  const full = await userRepo.findByEmail("nuevo@test.com");
  assert.ok(full);
  assert.equal(await hasher.verify("Password123", full.passwordHash), true);
  assert.equal(await hasher.verify("WrongPass", full.passwordHash), false);
});
