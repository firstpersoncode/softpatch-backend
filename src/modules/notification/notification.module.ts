import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { UserService } from 'src/modules/user/user.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { NotificationService } from './notification.service';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { CacheModule } from 'src/services/cache.module';

const ENTITIES = [UserEntity, TokenEntity];
const REPOSITORIES = [UserRepository, TokenRepository];
const SERVICES = [NotificationService, UserService];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  RabbitMQService,
];

@Module({
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class NotificationModule {}
