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
import { FileEntity } from 'src/entities/file.entity';
import { AgencyAuthService } from './agency-auth.service';
import { AgencyDetailsService } from './agency-details.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';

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
      FileEntity,
    ]),
  ],
  controllers: [AgencyController],
  providers: [
    AgencyService,
    AgencyAuthService,
    AgencyDetailsService,
    SendgridService,
    JWTService,
  ],
})
export class AgencyModule {}
