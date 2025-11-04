import {
  Body,
  Controller,
  Get,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import {
  ExperienceDto,
  ProfileDto,
  ProjectDto,
  SkillDto,
  TalentProfileService,
} from './talent-profile.service';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { MessageDto } from 'src/dtos/response.dtos';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TalentService } from './talent.service';

@Controller('api/talent')
export class TalentController {
  constructor(
    private readonly talentService: TalentService,
    private readonly talentProfileService: TalentProfileService,
  ) {}

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('entity')
  async getEntity(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<TalentEntity> {
    return this.talentService.getEntity(session.user);
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('profile')
  async saveProfile(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    profile: ProfileDto,
  ): Promise<MessageDto> {
    await this.talentProfileService.saveProfile(session.user, profile);
    return { message: 'Profile saved successfully.' };
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post('profile/resume')
  async uploadResume(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.talentProfileService.uploadResume(session.user, files[0]);
    return { message: 'Resume file uploaded successfully' };
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('profile/experiences')
  async saveExperiences(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    experiences: ExperienceDto[],
  ): Promise<MessageDto> {
    await this.talentProfileService.saveExperiences(session.user, experiences);
    return { message: 'Profile saved successfully.' };
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('profile/projects')
  async saveProjects(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    projects: ProjectDto[],
  ): Promise<MessageDto> {
    await this.talentProfileService.saveProjects(session.user, projects);
    return { message: 'Profile saved successfully.' };
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('profile/skills')
  async saveSkills(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    skills: SkillDto[],
  ): Promise<MessageDto> {
    await this.talentProfileService.saveSkills(session.user, skills);
    return { message: 'Profile saved successfully.' };
  }
}
