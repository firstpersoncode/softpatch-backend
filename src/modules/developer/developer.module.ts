import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeveloperController } from './developer.controller';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from './developer-profile.service';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { AuthEntity } from 'src/entities/auth.entity';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      SessionEntity,
      AuthEntity,
      DeveloperEntity,
      DeveloperProfileEntity,
      DeveloperEducationEntity,
      DeveloperCertificationEntity,
      DeveloperExperienceEntity,
      DeveloperProjectEntity,

      AdminEntity,
      AgencyEntity,

      FrameworkEntity,
    ]),
  ],
  controllers: [DeveloperController],
  providers: [
    DeveloperAuthService,
    DeveloperRequestPasswordService,
    DeveloperProfileService,
    SendgridService,
    JWTService,
  ],
})
export class DeveloperModule {}
