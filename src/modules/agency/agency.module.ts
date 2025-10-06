import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgencyController } from './agency.controller';
import { AgencyAuthService } from './agency-auth.service';
import { JWTService } from 'src/services/jwt.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyService } from './agency.service';
import { AgencyDevelopersService } from './developer/agency-developers.service';
import { AgencyDeveloperProfileService } from './developer/agency-developer-profile.service';
import {
  CategoryEntity,
  CategoryRepository,
} from 'src/entities/category.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { adminEntities, adminRepositories } from 'src/entities/admin';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import {
  developerEntities,
  developerRepositories,
} from 'src/entities/developer';
import { clientEntities, clientRepositories } from 'src/entities/client';
import { AgencyGoogleAuthService } from './agency-google-auth.service';
import { AgencyLinkedInAuthService } from './agency-linkedin-auth.service';
import { AgencyHiringService } from './hiring/agency-hiring.service';
import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
import { AgencyTestService } from './test/agency-test.service';
import { AgencyHiringActionService } from './hiring/agency-hiring-action.service';
import {
  organizationEntities,
  organizationRepositories,
} from 'src/entities/organization';
import { AgencyOrganizationService } from './organization/agency-organization.service';
import { AgencyEmployeesService } from './employees/agency-employees.service';
import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
import { AgencyScheduleService } from './schedule/agency-schedule.service';
import { AgencyDeveloperController } from './developer/agency-developer.controller';
import { AgencyEmployeesController } from './employees/agency-employees.controller';
import { AgencyHiringController } from './hiring/agency-hiring.controller';
import { AgencyOrganizationController } from './organization/agency-organization.controller';
import { AgencyScheduleController } from './schedule/agency-schedule.controller';
import { AgencyTestController } from './test/agency-test.controller';
import { ResendService } from 'src/services/resend.service';
import {
  skillTestEntities,
  skillTestRepositories,
} from 'src/entities/skill-test';
import { DeveloperTestService } from '../developer/test/developer-test.service';
import { AgencySystemTestService } from './test/agency-system-test.service';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  CategoryEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
  ...pipelineEntities,
  ...organizationEntities,
  ...scheduleEntities,
  ...skillTestEntities,
];

const RELATIONAL_ENTITIES = [];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  CategoryRepository,
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
  ...pipelineRepositories,
  ...organizationRepositories,
  ...scheduleRepositories,
  ...skillTestRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  AgencyService,
  AgencyAuthService,
  AgencyGoogleAuthService,
  AgencyLinkedInAuthService,
  AgencyRequestPasswordService,
  AgencyProfileService,
  AgencyDevelopersService,
  AgencyDeveloperProfileService,
  AgencyTestService,
  AgencySystemTestService,
  AgencyHiringService,
  AgencyHiringActionService,
  AgencyOrganizationService,
  AgencyEmployeesService,
  AgencyScheduleService,
  DeveloperTestService,
];

const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  S3UploaderService,
  // ZohoMiddlewareService,
];

@Module({
  controllers: [
    AgencyController,
    AgencyDeveloperController,
    AgencyEmployeesController,
    AgencyHiringController,
    AgencyOrganizationController,
    AgencyScheduleController,
    AgencyTestController,
  ],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class AgencyModule {}
