import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgencyController } from './agency.controller';
import { AgencyService } from './agency.service';
import { AgencyJobEntity } from 'src/entities/agency_job.entity';
import { AgencyDeveloperEntity } from 'src/entities/agency_developer.entity';
import { AgencyTestEntity } from 'src/entities/agency_test.entity';
import { AgencyTrainingEntity } from 'src/entities/agency_training.entity';
import { AgencyEntity } from 'src/entities/agency.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { AgencyProfileEntity } from 'src/entities/agency_profile.entity';
import { CategoryEntity } from 'src/entities/category.entity';
import { JobEntity } from 'src/entities/job.entity';
import { FileEntity } from 'src/entities/file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AgencyEntity,
      AgencyProfileEntity,
      AgencyJobEntity,
      AgencyDeveloperEntity,
      AgencyTestEntity,
      AgencyTrainingEntity,
      FrameworkEntity,
      CategoryEntity,
      JobEntity,
      FileEntity,
    ]),
  ],
  controllers: [AgencyController],
  providers: [AgencyService],
})
export class AgencyModule {}
