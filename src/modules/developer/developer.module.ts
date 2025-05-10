import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeveloperController } from './developer.controller';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from './developer-profile.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperTestService } from './developer-test.service';
import {
  CategoryEntity,
  CategoryRepository,
} from 'src/entities/category.entity';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { adminEntities, adminRepositories } from 'src/entities/admin';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import {
  developerEntities,
  developerRepositories,
} from 'src/entities/developer';
import { clientEntities, clientRepositories } from 'src/entities/client';
import {
  NotificationEntity,
  NotificationRepository,
} from 'src/entities/notification.entity';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  CategoryEntity,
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
  CategoryRepository,
  NotificationRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  DeveloperAuthService,
  DeveloperRequestPasswordService,
  DeveloperProfileService,
  DeveloperTestService,
];

const ADD_ONS = [
  EntityTransactionService,
  SendgridService,
  JWTService,
  // ZohoMiddlewareService,
];

@Module({
  controllers: [DeveloperController],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class DeveloperModule {}
