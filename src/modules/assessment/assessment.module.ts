import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { AssessmentService } from './assessment.service';
import { AssessmentController } from './assessment.controller';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { openingEntities, openingRepositories } from 'src/entities/opening';
import {
  assessmentEntities,
  assessmentRepositories,
} from 'src/entities/assessment';
import { GithubService } from 'src/services/github.service';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import { CacheModule } from 'src/services/cache.module';
import { SessionModule } from '../session/session.module';

const ENTITIES = [
  TokenEntity,
  ...agencyEntities,
  ...assessmentEntities,
  ...openingEntities,
];
const REPOSITORIES = [
  TokenRepository,
  ...agencyRepositories,
  ...assessmentRepositories,
  ...openingRepositories,
];
const SERVICES = [AssessmentService];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  GithubService,
];

@Module({
  controllers: [AssessmentController],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule, SessionModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class AssessmentModule {}
