import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeveloperController } from './developer.controller';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperGoogleAuthService } from './developer-google-auth.service';
import { DeveloperLinkedInAuthService } from './developer-linkedin-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from './developer-profile.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperTestService } from './developer-test.service';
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
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { DeveloperTestTakingService } from './developer-test-taking.service';
import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
import { DeveloperHiringActionService } from './developer-hiring-action.service';
import { DeveloperHiringService } from './developer-hiring.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { AgencyHiringService } from '../agency/agency-hiring.service';
import {
  organizationEntities,
  organizationRepositories,
} from 'src/entities/organization';
import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
import { DeveloperScheduleService } from './developer-schedule.service';
import { DeveloperAgencyTestService } from './developer-agency-test.service';
import { DeveloperJobService } from './developer-job.service';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  FrameworkEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
  ...skillTestEntities,
  ...pipelineEntities,
  ...organizationEntities,
  ...scheduleEntities,
];

const RELATIONAL_ENTITIES = [];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  FrameworkRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
  ...skillTestRepositories,
  ...pipelineRepositories,
  ...organizationRepositories,
  ...scheduleRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  DeveloperAuthService,
  DeveloperGoogleAuthService,
  DeveloperLinkedInAuthService,
  DeveloperRequestPasswordService,
  DeveloperProfileService,
  DeveloperTestService,
  DeveloperTestTakingService,
  DeveloperHiringService,
  DeveloperHiringActionService,
  AgencyHiringService,
  DeveloperScheduleService,
  DeveloperAgencyTestService,
  DeveloperJobService,
];

const ADD_ONS = [
  EntityTransactionService,
  SendgridService,
  JWTService,
  S3UploaderService,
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
