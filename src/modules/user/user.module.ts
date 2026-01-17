import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { CacheModule } from 'src/services/cache.module';
import { SessionModule } from '../session/session.module';

const ENTITIES = [UserEntity, TokenEntity];
const REPOSITORIES = [UserRepository, TokenRepository];
const SERVICES = [UserService];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
];

@Module({
  controllers: [UserController],
  imports: [TypeOrmModule.forFeature(ENTITIES), CacheModule, SessionModule],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class UserModule {}
