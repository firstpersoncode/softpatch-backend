import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from 'src/guards/roles.guard';
import { UserService } from '../user/user.service';
import { DeveloperController } from './developer.controller';
import { DeveloperEntity } from './developer.entity';
import { UserEntity } from 'src/modules/user/user.entity';
import { DeveloperService } from './developer.service';

@Module({
  imports: [TypeOrmModule.forFeature([DeveloperEntity, UserEntity])],
  controllers: [DeveloperController],
  providers: [
    DeveloperService,
    UserService,
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class DeveloperModule {}
