import { Body, Controller, Get, Put, Query, UseGuards } from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { AgencyDto, RecruiterAgencyService } from './recruiter-agency.service';
import { MessageDto } from 'src/dtos/response.dtos';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { RecruiterService } from '../recruiter.service';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';

@Controller('api/recruiter/agency')
export class RecruiterAgencyController {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly recruiterAgencyService: RecruiterAgencyService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getAgencies(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<AgencyEntity[]> {
    return this.recruiterAgencyService.getAgencies(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put()
  async updateAgency(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    agency: AgencyDto,
  ): Promise<MessageDto> {
    await this.recruiterAgencyService.updateAgency(session, agency);
    return { message: 'Agency updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('selected')
  async getSelectedAgency(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<AgencyEntity> {
    return this.recruiterService.getSelectedAgency(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('switch')
  async selectAgency(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query('agencyId') agencyId: string,
  ): Promise<MessageDto> {
    await this.recruiterAgencyService.selectAgency(session, Number(agencyId));

    return { message: 'Agency switched successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('labels')
  async getAgencyLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<AgencyLabelEntity[]> {
    return this.recruiterAgencyService.getAgencyLabels(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put('github')
  async saveGithub(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    github: {
      github_org_slug: string;
      github_access_token: string;
    },
  ): Promise<MessageDto> {
    await this.recruiterAgencyService.saveGithub(session, github);
    return { message: 'Agency Github updated successfully.' };
  }
}
