import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { TalentController } from './talent.controller';
import { TalentService } from './talent.service';
import { talentEntities, talentRepositories } from 'src/entities/talent';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { JWTService } from 'src/services/jwt.service';
import { TalentProfileService } from './talent-profile.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import {
  assessmentEntities,
  assessmentRepositories,
} from 'src/entities/assessment';
import { TalentAssessmentController } from './assessment/talent-assessment.controller';
import { TalentAssessmentService } from './assessment/talent-assessment.service';
import { TalentOpeningController } from './opening/talent-opening.controller';
import { openingEntities, openingRepositories } from 'src/entities/opening';
import { TalentOpeningService } from './opening/talent-opening.service';
import { CacheModule } from 'src/services/cache.module';
import { SessionModule } from '../session/session.module';

const ENTITIES = [
  UserEntity,
  TokenEntity,
  FrameworkEntity,
  ...talentEntities,
  ...assessmentEntities,
  ...openingEntities,
];
const REPOSITORIES = [
  UserRepository,
  TokenRepository,
  FrameworkRepository,
  ...talentRepositories,
  ...assessmentRepositories,
  ...openingRepositories,
];
const SERVICES = [
  TalentService,
  TalentProfileService,
  TalentAssessmentService,
  TalentOpeningService,
];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  S3UploaderService,
];

@Module({
  controllers: [
    TalentController,
    TalentAssessmentController,
    TalentOpeningController,
  ],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule, SessionModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class TalentModule {}
