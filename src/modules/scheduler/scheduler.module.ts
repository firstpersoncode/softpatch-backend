import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SendgridService } from 'src/services/sendgrid.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { adminEntities, adminRepositories } from 'src/entities/admin';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import {
  developerEntities,
  developerRepositories,
} from 'src/entities/developer';
import { clientEntities, clientRepositories } from 'src/entities/client';
import { SchedulerService } from './scheduler.service';
import {
  NotificationEntity,
  NotificationRepository,
} from 'src/entities/notification.entity';
import { DeveloperProfileService } from '../developer/developer-profile.service';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  NotificationEntity,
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
  NotificationRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [SchedulerService, DeveloperProfileService];

const ADD_ONS = [EntityTransactionService, SendgridService];

@Module({
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class SchedulerModule {}
