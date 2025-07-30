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
import { ClientJobService } from './client-job.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { ClientGoogleAuthService } from './client-google-auth.service';
import { ClientLinkedInAuthService } from './client-linkedin-auth.service';
import { ClientHiringActionService } from './client-hiring-action.service';
import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
import { AgencyHiringService } from '../agency/agency-hiring.service';
import { ClientHiringService } from './client-hiring.service';
import {
  organizationEntities,
  organizationRepositories,
} from 'src/entities/organization';
import { ClientEmployeesService } from './client-employees.service';
import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
import { ClientScheduleService } from './client-schedule.service';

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
