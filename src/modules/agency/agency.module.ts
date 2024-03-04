import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from 'src/guards/roles.guard';
import { UserService } from '../user/user.service';
import { AgencyController } from './agency.controller';
import { UserEntity } from 'src/modules/user/user.entity';
import { AgencyEntity } from './agency.entity';
import { AgencyService } from './agency.service';
import { AgencyDeveloperEntity } from './agency-developer.entity';
import { AgencyJobEntity } from './agency-job.entity';
import { AgencyTestEntity } from './agency-test.entity';
import { AgencyTrainingEntity } from './agency-training.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AgencyEntity,
      UserEntity,
      AgencyDeveloperEntity,
      AgencyJobEntity,
      AgencyTestEntity,
      AgencyTrainingEntity,
    ]),
  ],
  controllers: [AgencyController],
  providers: [
    AgencyService,
    UserService,
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AgencyModule {}
