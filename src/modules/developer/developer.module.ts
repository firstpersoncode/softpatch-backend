import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeveloperController } from './developer.controller';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from './developer-profile.service';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { AuthEntity } from 'src/entities/auth.entity';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { AdminRepository } from 'src/repositories/admin/admin.repository';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperProfileRepository } from 'src/repositories/developer/developer_profile.repository';
import { DeveloperEducationRepository } from 'src/repositories/developer/developer_education.repository';
import { DeveloperCertificationRepository } from 'src/repositories/developer/developer_certification.repository';
import { DeveloperExperienceRepository } from 'src/repositories/developer/developer_experience.repository';
import { DeveloperProjectRepository } from 'src/repositories/developer/developer_project.repository';
import { DeveloperZohoService } from './developer-zoho.service';
import { DeveloperTestService } from './developer-test.service';
import { AgencyTestRepository } from 'src/repositories/agency/agency_test.repository';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { CategoryRepository } from 'src/repositories/category.repository';
import { CategoryEntity } from 'src/entities/category.entity';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  AdminEntity,
  AgencyEntity,
  AgencyTestEntity,
  DeveloperEntity,
  CategoryEntity,
];

const RELATIONAL_ENTITIES = [
  DeveloperProfileEntity,
  DeveloperEducationEntity,
  DeveloperCertificationEntity,
  DeveloperExperienceEntity,
  DeveloperProjectEntity,
];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  AdminRepository,
  AgencyRepository,
  AgencyTestRepository,
  DeveloperRepository,
  CategoryRepository,
];

const RELATIONAL_REPOSITORIES = [
  DeveloperProfileRepository,
  DeveloperEducationRepository,
  DeveloperCertificationRepository,
  DeveloperExperienceRepository,
  DeveloperProjectRepository,
];

const SERVICES = [
  DeveloperAuthService,
  DeveloperRequestPasswordService,
  DeveloperProfileService,
  DeveloperZohoService,
  DeveloperTestService,
];

const ADD_ONS = [EntityTransactionService, SendgridService, JWTService];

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
