import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { ResendService } from 'src/services/resend.service';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SessionGoogleService } from './session-google.service';
import { SessionLinkedInService } from './session-linkedin.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { GoogleService } from 'src/services/google.service';

const ENTITIES = [UserEntity, TokenEntity];
const REPOSITORIES = [UserRepository, TokenRepository];
const SERVICES = [SessionService, SessionGoogleService, SessionLinkedInService];
const ADD_ONS = [
  EntityTransactionService,
  ResendService,
  JWTService,
  GoogleService,
];

@Module({
  controllers: [SessionController],
  imports: [TypeOrmModule.forFeature(ENTITIES)],
  providers: [...REPOSITORIES, ...SERVICES, ...ADD_ONS],
})
export class SessionModule {}
