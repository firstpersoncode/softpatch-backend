import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgencyController } from './agency.controller';
import { AgencyJobEntity } from 'src/entities/agency/agency_job.entity';
import { AgencyDeveloperEntity } from 'src/entities/agency/agency_developer.entity';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { AgencyTrainingEntity } from 'src/entities/agency/agency_training.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';
import { CategoryEntity } from 'src/entities/category.entity';
import { FileEntity } from 'src/entities/file.entity';
import { AgencyAuthService } from './agency-auth.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { AuthEntity } from 'src/entities/auth.entity';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      SessionEntity,
      AuthEntity,
      AgencyEntity,
      AgencyProfileEntity,
      AgencyJobEntity,
      AgencyDeveloperEntity,
      AgencyTestEntity,
      AgencyTrainingEntity,

      AdminEntity,
      DeveloperEntity,

      FrameworkEntity,
      CategoryEntity,
      FileEntity,
    ]),
  ],
  controllers: [AgencyController],
  providers: [
    AgencyAuthService,
    AgencyRequestPasswordService,
    SendgridService,
    JWTService,
  ],
})
export class AgencyModule {}
