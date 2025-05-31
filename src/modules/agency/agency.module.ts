import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgencyController } from './agency.controller';
import { AgencyAuthService } from './agency-auth.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyService } from './agency.service';
import { AgencyDevelopersService } from './agency-developers.service';
import { AgencyDeveloperProfileService } from './agency-developer-profile.service';
import { AgencyTestService } from './agency-test.service';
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

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  CategoryEntity,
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
  ...adminRepositories,
  ...agencyRepositories,
  ...developerRepositories,
  ...clientRepositories,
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
];

const ADD_ONS = [
  EntityTransactionService,
  SendgridService,
  JWTService,
  S3UploaderService,
  // ZohoMiddlewareService,
];

@Module({
  controllers: [AgencyController],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class AgencyModule {}
