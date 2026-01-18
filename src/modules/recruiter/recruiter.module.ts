import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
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
import { RecruiterOpeningController } from './opening/recruiter-opening.controller';
import { openingEntities, openingRepositories } from 'src/entities/opening';
import { RecruiterOpeningService } from './opening/recruiter-opening.service';
import { RecruiterTalentGroupController } from './talent-group/recruiter-talent-group.controller';
import { RecruiterTalentGroupService } from './talent-group/recruiter-talent-group.service';
import { talentEntities, talentRepositories } from 'src/entities/talent';
import { RecruiterAssessmentController } from './assessment/recruiter-assessment.controller';
import { RecruiterAssessmentService } from './assessment/recruiter-assessment.service';
import {
  assessmentEntities,
  assessmentRepositories,
} from 'src/entities/assessment';
import { RecruiterOpeningPipelineController } from './opening-pipeline/recruiter-opening-pipeline.controller';
import { RecruiterOpeningPipelineService } from './opening-pipeline/recruiter-opening-pipeline.service';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import { RecruiterAgencyController } from './agency/recruiter-agency.controller';
import { RecruiterAgencyService } from './agency/recruiter-agency.service';
import { GoogleService } from 'src/services/google.service';
import { GithubService } from 'src/services/github.service';
import { RecruiterOpeningPipelineActionService } from './opening-pipeline/recruiter-opening-pipeline-action.service';
import { CacheModule } from 'src/services/cache.module';
import { SessionModule } from '../session/session.module';
import { RabbitMQService } from 'src/services/rabbitmq.service';

const ENTITIES = [
  UserEntity,
  TokenEntity,
  FrameworkEntity,
  ...talentEntities,
  ...recruiterEntities,
  ...agencyEntities,
  ...companyEntities,
  ...openingEntities,
  ...assessmentEntities,
];
const REPOSITORIES = [
  UserRepository,
  TokenRepository,
  FrameworkRepository,
  ...talentRepositories,
  ...recruiterRepositories,
  ...agencyRepositories,
  ...companyRepositories,
  ...openingRepositories,
  ...assessmentRepositories,
];
const SERVICES = [
  RecruiterService,
  RecruiterProfileService,
  RecruiterAgencyService,
  RecruiterCompanyService,
  RecruiterOpeningService,
  RecruiterTalentGroupService,
  RecruiterAssessmentService,
  RecruiterOpeningPipelineService,
  RecruiterOpeningPipelineActionService,
];
const ADD_ONS = [
  EntityTransactionService,
  RabbitMQService,
  JWTService,
  S3UploaderService,
  GoogleService,
  GithubService,
];

@Module({
  controllers: [
    RecruiterController,
    RecruiterAgencyController,
    RecruiterCompanyController,
    RecruiterOpeningController,
    RecruiterTalentGroupController,
    RecruiterAssessmentController,
    RecruiterOpeningPipelineController,
  ],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule, SessionModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class RecruiterModule {}
