import { getDbPool } from "@/infrastructure/db/pool";
import { PgUserRepository } from "@/infrastructure/repositories/PgUserRepository";
import { PgRaffleRepository } from "@/infrastructure/repositories/PgRaffleRepository";
import { PgTicketRepository } from "@/infrastructure/repositories/PgTicketRepository";
import { ScryptPasswordHasher } from "@/infrastructure/security/ScryptPasswordHasher";
import { JwtTokenService } from "@/infrastructure/security/JwtTokenService";

import { LoginUseCase } from "@/application/use-cases/auth/LoginUseCase";
import { GetCurrentUserUseCase } from "@/application/use-cases/auth/GetCurrentUserUseCase";
import { CreateUserUseCase } from "@/application/use-cases/users/CreateUserUseCase";
import { ListUsersUseCase } from "@/application/use-cases/users/ListUsersUseCase";
import { UpdateUserUseCase } from "@/application/use-cases/users/UpdateUserUseCase";
import { CreateRaffleUseCase } from "@/application/use-cases/raffles/CreateRaffleUseCase";
import { UpdateRaffleUseCase } from "@/application/use-cases/raffles/UpdateRaffleUseCase";
import { ListUserRafflesUseCase } from "@/application/use-cases/raffles/ListUserRafflesUseCase";
import { GetRaffleDetailsUseCase } from "@/application/use-cases/raffles/GetRaffleDetailsUseCase";
import { ManageOrganizersUseCase } from "@/application/use-cases/raffles/ManageOrganizersUseCase";
import { DeleteRaffleUseCase } from "@/application/use-cases/raffles/DeleteRaffleUseCase";
import { SellOrUpdateTicketUseCase } from "@/application/use-cases/tickets/SellOrUpdateTicketUseCase";
import { ReleaseTicketUseCase } from "@/application/use-cases/tickets/ReleaseTicketUseCase";
import { PublicLookupTicketsUseCase } from "@/application/use-cases/tickets/PublicLookupTicketsUseCase";
import { RecordDrawWinnerUseCase } from "@/application/use-cases/tickets/RecordDrawWinnerUseCase";

export function getContainer() {
  const pool = getDbPool();
  const userRepo = new PgUserRepository(pool);
  const raffleRepo = new PgRaffleRepository(pool);
  const ticketRepo = new PgTicketRepository(pool);
  const passwordHasher = new ScryptPasswordHasher();
  const tokenService = new JwtTokenService();

  return {
    pool,
    tokenService,
    passwordHasher,
    useCases: {
      login: new LoginUseCase(userRepo, passwordHasher, tokenService),
      getCurrentUser: new GetCurrentUserUseCase(userRepo),
      createUser: new CreateUserUseCase(userRepo, passwordHasher),
      listUsers: new ListUsersUseCase(userRepo),
      updateUser: new UpdateUserUseCase(userRepo, passwordHasher),
      createRaffle: new CreateRaffleUseCase(raffleRepo),
      updateRaffle: new UpdateRaffleUseCase(raffleRepo, ticketRepo),
      listUserRaffles: new ListUserRafflesUseCase(raffleRepo),
      getRaffleDetails: new GetRaffleDetailsUseCase(raffleRepo, ticketRepo),
      manageOrganizers: new ManageOrganizersUseCase(raffleRepo, userRepo),
      deleteRaffle: new DeleteRaffleUseCase(raffleRepo),
      sellOrUpdateTicket: new SellOrUpdateTicketUseCase(raffleRepo, ticketRepo),
      releaseTicket: new ReleaseTicketUseCase(raffleRepo, ticketRepo),
      publicLookupTickets: new PublicLookupTicketsUseCase(raffleRepo, ticketRepo),
      recordDrawWinner: new RecordDrawWinnerUseCase(raffleRepo, ticketRepo),
    },
  };
}
