import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeveloperController } from './developer.controller';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { DeveloperService } from './developer.service';
import { DeveloperProfileEntity } from 'src/entities/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer_project.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { JWTService } from 'src/services/jwt.service';
import { SendgridService } from 'src/services/sendgrid.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DeveloperEntity,
      DeveloperProfileEntity,
      DeveloperEducationEntity,
      DeveloperCertificationEntity,
      DeveloperExperienceEntity,
      DeveloperProjectEntity,
      FrameworkEntity,
    ]),
  ],
  controllers: [DeveloperController],
  providers: [
    DeveloperService,
    DeveloperAuthService,
    DeveloperRequestPasswordService,
    SendgridService,
    JWTService,
  ],
})
export class DeveloperModule {}
