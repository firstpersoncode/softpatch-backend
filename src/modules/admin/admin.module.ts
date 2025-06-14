import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { SendgridService } from 'src/services/sendgrid.service';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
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
import { AdminTestService } from './admin-test.service';
import {
  skillTestEntities,
  skillTestRepositories,
} from 'src/entities/skill-test';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { AdminFrameworkService } from './admin-framework.service';
import { AdminCustomFrameworkService } from './admin-custom-framework.service';
import { OpenAiService } from 'src/services/openai.service';
import { AdminTestGenerateService } from './admin-test-generate.service';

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
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  AdminAuthService,
  AdminRequestPasswordService,
  AdminUsersService,
  AdminTestService,
  AdminFrameworkService,
  AdminCustomFrameworkService,
  AdminTestGenerateService,
];

const ADD_ONS = [
  S3UploaderService,
  EntityTransactionService,
  SendgridService,
  JWTService,
  OpenAiService,
  // ZohoMiddlewareService,
];

@Module({
  controllers: [AdminController],
  imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
  providers: [
    ...REPOSITORIES,
    ...RELATIONAL_REPOSITORIES,
    ...SERVICES,
    ...ADD_ONS,
  ],
})
export class AdminModule {}
