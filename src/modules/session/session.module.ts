import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SessionGoogleService } from './session-google.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { GoogleService } from 'src/services/google.service';
import { GithubService } from 'src/services/github.service';
import { SessionGithubService } from './session-github.service';
import { agencyEntities, agencyRepositories } from 'src/entities/agency';
import { CacheModule } from 'src/services/cache.module';
import { AppCacheService } from 'src/services/app-cache.service';
import { RabbitMQService } from 'src/services/rabbitmq.service';

const ENTITIES = [UserEntity, TokenEntity, ...agencyEntities];
const REPOSITORIES = [UserRepository, TokenRepository, ...agencyRepositories];
const SERVICES = [SessionService, SessionGoogleService, SessionGithubService];
const ADD_ONS = [
  EntityTransactionService,
  RabbitMQService,
  JWTService,
  GoogleService,
  GithubService,
  AppCacheService, // Singleton app-level cache
];

@Module({
  controllers: [SessionController],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
  exports: [AppCacheService], // Export so other modules can use it
})
export class SessionModule {}
