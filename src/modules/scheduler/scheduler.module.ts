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
import {
  skillTestEntities,
  skillTestRepositories,
} from 'src/entities/skill-test';
import {
  NotificationEntity,
  NotificationRepository,
} from 'src/entities/notification.entity';
import { DeveloperProfileService } from '../developer/developer-profile.service';
import { SchedulerProfileCompletionService } from './scheduler-profile-completion.service';
import { SchedulerObsoleteSkillsService } from './scheduler-obsolete-skills.service';
import { SchedulerNewSkillTestsService } from './scheduler-new-skill-tests.service';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  NotificationEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
  ...skillTestEntities,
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
  ...skillTestRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  SchedulerProfileCompletionService,
  SchedulerObsoleteSkillsService,
  SchedulerNewSkillTestsService,
  DeveloperProfileService,
];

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
