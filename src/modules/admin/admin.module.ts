import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './users/admin-users.service';
import { JWTService } from 'src/services/jwt.service';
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
import { AdminTestService } from './test/admin-test.service';
import {
  skillTestEntities,
  skillTestRepositories,
} from 'src/entities/skill-test';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { AdminFrameworkService } from './framework/admin-framework.service';
import { AdminCustomFrameworkService } from './custom-framework/admin-custom-framework.service';
import { ResendService } from 'src/services/resend.service';
import { AdminTestController } from './test/admin-test.controller';
import { AdminUsersController } from './users/admin-users.controller';
import { AdminFrameworkController } from './framework/admin-framework.controller';
import { AdminCustomFrameworkController } from './custom-framework/admin-custom-framework.controller';
import { AdminNotificationAgencyInvitationReminderService } from './notification/admin-notification-agency-invitation-reminder.service';
import { AdminNotificationProfileCompletionService } from './notification/admin-notification-profile-completion.service';
import { AdminNotificationSkillTestsRecommendService } from './notification/admin-notification-skill-tests-recommend.service';
import { AgencyHiringService } from '../agency/hiring/agency-hiring.service';
import { DeveloperProfileService } from '../developer/developer-profile.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import {
  organizationEntities,
  organizationRepositories,
} from 'src/entities/organization';
import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
import { AdminNotificationController } from './notification/admin-notification.controller';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  FrameworkEntity,
  TokenEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
  ...skillTestEntities,
  ...organizationEntities,
  ...pipelineEntities,
  ...scheduleEntities,
];

const RELATIONAL_ENTITIES = [];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  FrameworkRepository,
  TokenRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
  ...skillTestRepositories,
  ...organizationRepositories,
  ...pipelineRepositories,
  ...scheduleRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  AdminAuthService,
  AdminRequestPasswordService,
  AdminUsersService,
  AdminTestService,
  AdminFrameworkService,
  AdminCustomFrameworkService,

  AdminNotificationAgencyInvitationReminderService,
  AdminNotificationProfileCompletionService,
  AdminNotificationSkillTestsRecommendService,
  AgencyHiringService,
  DeveloperProfileService,
];

const ADD_ONS = [
  S3UploaderService,
  EntityTransactionService,
  ResendService,
  JWTService,
  // ZohoMiddlewareService,
];

@Module({
  controllers: [
    AdminController,
    AdminTestController,
    AdminUsersController,
    AdminFrameworkController,
    AdminCustomFrameworkController,
    AdminNotificationController,
  ],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class AdminModule {}
