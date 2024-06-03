import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { AdminController } from './admin.controller';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { AuthEntity } from 'src/entities/auth.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { AdminRepository } from 'src/repositories/admin/admin.repository';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  AdminEntity,
  AgencyEntity,
  DeveloperEntity,
];

const RELATIONAL_ENTITIES = [];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  AdminRepository,
  AgencyRepository,
  DeveloperRepository,
];

const RELATIONAL_REPOSITORIES = [];

const SERVICES = [
  AdminAuthService,
  AdminRequestPasswordService,
  AdminUsersService,
];

const ADD_ONS = [EntityTransactionService, SendgridService, JWTService];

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
