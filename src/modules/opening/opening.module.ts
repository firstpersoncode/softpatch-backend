import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { OpeningService } from './opening.service';
import { OpeningController } from './opening.controller';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { openingEntities, openingRepositories } from 'src/entities/opening';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { CacheModule } from 'src/services/cache.module';
import { SessionModule } from '../session/session.module';
import { RabbitMQService } from 'src/services/rabbitmq.service';

const ENTITIES = [UserEntity, TokenEntity, ...openingEntities];
const REPOSITORIES = [UserRepository, TokenRepository, ...openingRepositories];
const SERVICES = [OpeningService];
const ADD_ONS = [
  EntityTransactionService,
  RabbitMQService,
  JWTService,
  S3UploaderService,
];

@Module({
  controllers: [OpeningController],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule, SessionModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class OpeningModule {}
