import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { RecruiterController } from './recruiter.controller';
import { RecruiterService } from './recruiter.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { JWTService } from 'src/services/jwt.service';
import { RecruiterProfileService } from './recruiter-profile.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import {
  recruiterEntities,
  recruiterRepositories,
} from 'src/entities/recruiter';
import { RecruiterCompanyService } from './company/recruiter-company.service';
import { companyEntities, companyRepositories } from 'src/entities/company';
import { RecruiterCompanyController } from './company/recruiter-company.controller';

const ENTITIES = [
  UserEntity,
  TokenEntity,
  FrameworkEntity,
  ...recruiterEntities,
  ...companyEntities,
];
const REPOSITORIES = [
  UserRepository,
  TokenRepository,
  FrameworkRepository,
  ...recruiterRepositories,
  ...companyRepositories,
];
const SERVICES = [
  RecruiterService,
  RecruiterProfileService,
  RecruiterCompanyService,
];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  S3UploaderService,
];

@Module({
  controllers: [RecruiterController, RecruiterCompanyController],
  imports: [TypeOrmModule.forFeature(ENTITIES)],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class RecruiterModule {}
