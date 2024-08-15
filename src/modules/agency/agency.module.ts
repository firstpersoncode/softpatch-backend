import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgencyController } from './agency.controller';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { AgencyAuthService } from './agency-auth.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { AuthEntity } from 'src/entities/auth.entity';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { AdminRepository } from 'src/repositories/admin/admin.repository';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';
import { AgencyProfileRepository } from 'src/repositories/agency/agency_profile.repository';
import { AgencyService } from './agency.service';
import { AgencyDevelopersService } from './agency-developers.service';
import { AgencyDeveloperProfileService } from './agency-developer-profile.service';
import { DeveloperProfileRepository } from 'src/repositories/developer/developer_profile.repository';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperEducationRepository } from 'src/repositories/developer/developer_education.repository';
import { DeveloperCertificationRepository } from 'src/repositories/developer/developer_certification.repository';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceRepository } from 'src/repositories/developer/developer_experience.repository';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import { DeveloperProjectRepository } from 'src/repositories/developer/developer_project.repository';

const ENTITIES = [
  UserEntity,
  SessionEntity,
  AuthEntity,
  AdminEntity,
  AgencyEntity,
  DeveloperEntity,
  DeveloperProfileEntity,
  DeveloperEducationEntity,
  DeveloperCertificationEntity,
  DeveloperExperienceEntity,
  DeveloperProjectEntity,
];

const RELATIONAL_ENTITIES = [AgencyProfileEntity];

const REPOSITORIES = [
  UserRepository,
  SessionRepository,
  AuthRepository,
  AdminRepository,
  AgencyRepository,
  DeveloperRepository,
  DeveloperProfileRepository,
  DeveloperEducationRepository,
  DeveloperCertificationRepository,
  DeveloperExperienceRepository,
  DeveloperProjectRepository,
];

const RELATIONAL_REPOSITORIES = [AgencyProfileRepository];

const SERVICES = [
  AgencyService,
  AgencyAuthService,
  AgencyRequestPasswordService,
  AgencyProfileService,
  AgencyDevelopersService,
  AgencyDeveloperProfileService,
];

const ADD_ONS = [EntityTransactionService, SendgridService, JWTService];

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
