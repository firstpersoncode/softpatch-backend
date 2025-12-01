import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import {
  ProfileDto,
  RecruiterProfileService,
} from './recruiter-profile.service';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { MessageDto } from 'src/dtos/response.dtos';
import { RecruiterService } from './recruiter.service';

@Controller('api/recruiter')
export class RecruiterController {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly recruiterProfileService: RecruiterProfileService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('entity')
  async getEntity(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<RecruiterEntity> {
    return this.recruiterService.getEntity(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('profile')
  async saveProfile(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    profile: ProfileDto,
  ): Promise<MessageDto> {
    await this.recruiterProfileService.saveProfile(session, profile);
    return { message: 'Profile saved successfully.' };
  }
}
