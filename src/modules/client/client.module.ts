import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SendgridService } from 'src/services/sendgrid.service';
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
import { ClientController } from './client.controller';
import { ClientAuthService } from './client-auth.service';
import { ClientRequestPasswordService } from './client-request-password.service';
import { ClientProfileService } from './client-profile.service';
import { ClientJobService } from './job/client-job.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { ClientGoogleAuthService } from './client-google-auth.service';
import { ClientLinkedInAuthService } from './client-linkedin-auth.service';
import { ClientHiringActionService } from './hiring/client-hiring-action.service';
import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
import { AgencyHiringService } from '../agency/hiring/agency-hiring.service';
import { ClientHiringService } from './hiring/client-hiring.service';
import {
  organizationEntities,
  organizationRepositories,
} from 'src/entities/organization';
import { ClientEmployeesService } from './employees/client-employees.service';
import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
import { ClientScheduleService } from './schedule/client-schedule.service';
import { ClientJobController } from './job/client-job.controller';
import { ClientHiringController } from './hiring/client-hiring.controller';
import { ClientScheduleController } from './schedule/client-schedule.controller';
import { ClientEmployeesController } from './employees/client-employees.controller';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  ...adminEntities,
  ...agencyEntities,
  ...developerEntities,
  ...clientEntities,
  ...pipelineEntities,
  ...organizationEntities,
  ...scheduleEntities,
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
  ...pipelineRepositories,
  ...organizationRepositories,
  ...scheduleRepositories,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  ClientAuthService,
  ClientGoogleAuthService,
  ClientLinkedInAuthService,
  ClientRequestPasswordService,
  ClientProfileService,
  ClientJobService,
  ClientHiringService,
  ClientHiringActionService,
  ClientEmployeesService,
  ClientScheduleService,
];

const ADD_ONS = [
  EntityTransactionService,
  SendgridService,
  JWTService,
  // ZohoMiddlewareService,
  S3UploaderService,
  AgencyHiringService,
];

@Module({
  controllers: [
    ClientController,
    ClientJobController,
    ClientHiringController,
    ClientScheduleController,
    ClientEmployeesController,
  ],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class ClientModule {}
