import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SendgridService } from 'src/services/sendgrid.service';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { adminEntities, adminRepositories } from 'src/entities/admin';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import {
  developerEntities,
  developerRepositories,
} from 'src/entities/developer';
import { clientEntities, clientRepositories } from 'src/entities/client';
import { ClientController } from './client.controller';
import { ClientAuthService } from './client-auth.service';
import { ClientRequestPasswordService } from './client-request-password.service';
import { ClientProfileService } from './client-profile.service';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
];

const RELATIONAL_ENTITIES = [];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  ClientAuthService,
  ClientRequestPasswordService,
  ClientProfileService,
];

const ADD_ONS = [
  EntityTransactionService,
  SendgridService,
  JWTService,
  ZohoMiddlewareService,
];

@Module({
  controllers: [ClientController],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class ClientModule {}
