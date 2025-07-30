import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AgencyAuthService } from './agency-auth.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import {
  AgencyDto,
  AgencyTestDto,
  DeveloperDto,
  DevelopersFiltersDto,
  InvitedDeveloperDto,
} from './agency.dtos';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyService } from './agency.service';
import { AgencyDevelopersService } from './agency-developers.service';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { AgencyDeveloperProfileService } from './agency-developer-profile.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AgencyGoogleAuthService } from './agency-google-auth.service';
import { AgencyLinkedInAuthService } from './agency-linkedin-auth.service';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { AgencyHiringService } from './agency-hiring.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { PipelineEntity } from 'src/entities/pipeline/pipeline.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { AgencyTestService } from './agency-test.service';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { AgencyHiringActionService } from './agency-hiring-action.service';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
import { AgencyOrganizationService } from './agency-organization.service';
import { OrganizationEntity } from 'src/entities/organization/organization.entity';
import { AgencyEmployeesService } from './agency-employees.service';
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { AgencyScheduleService } from './agency-schedule.service';
// import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api/agency')
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly agencyAuthService: AgencyAuthService,
    private readonly agencyRequestPasswordService: AgencyRequestPasswordService,
    private readonly agencyProfileService: AgencyProfileService,
    private readonly agencyDevelopersService: AgencyDevelopersService,
    private readonly agencyDeveloperProfileService: AgencyDeveloperProfileService,
    private readonly agencyGoogleAuthService: AgencyGoogleAuthService,
    private readonly agencyLinkedInAuthService: AgencyLinkedInAuthService,
    private readonly agencyTestService: AgencyTestService,
    private readonly agencyHiringService: AgencyHiringService,
    private readonly agencyHiringActionService: AgencyHiringActionService,
    private readonly agencyOrganizationService: AgencyOrganizationService,
    private readonly agencyEmployeesService: AgencyEmployeesService,
    private readonly agencyScheduleService: AgencyScheduleService,
  ) {}

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AgencyRolesGuard)
  @Get('agencies')
  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyService.getAgencies();
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AgencyEntity>;
    }
  > {
    delete session.user.password;
    return session;
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.agencyAuthService.signUp(body);
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });
    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.agencyAuthService.signIn(body);
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyAuthService.signOut(session);
    res.clearCookie(getCookieName('agency'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.agencyGoogleAuthService.initiateGoogleAuth();

    return {
      message: 'Google authentication initiated successfully',
      redirectUrl,
    };
  }

  @Get('auth/google/callback')
  async handleGoogleCallback(
    @Query('code') code: string,
    @Res() res: Response,
  ): Promise<void> {
    const { redirectUrl } =
      await this.agencyGoogleAuthService.handleGoogleCallback(code);

    res.redirect(redirectUrl);
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google/session')
  async validateGoogleSession(
    @Query('token') token: string,
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token: validatedToken, maxAge: validatedMaxAge } =
      await this.agencyGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('agency'), validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Google session validated successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/linkedin')
  async initiateLinkedInAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.agencyLinkedInAuthService.initiateLinkedInAuth();

    return {
      message: 'LinkedIn authentication initiated successfully',
      redirectUrl,
    };
  }

  @Get('auth/linkedin/callback')
  async handleLinkedInCallback(
    @Query('code') code: string,
    @Res() res: Response,
  ): Promise<void> {
    const { redirectUrl } =
      await this.agencyLinkedInAuthService.handleLinkedInCallback(code);

    res.redirect(redirectUrl);
  }

  @UseGuards(HeaderGuard)
  @Get('auth/linkedin/session')
  async validateLinkedInSession(
    @Query('token') token: string,
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token: validatedToken, maxAge: validatedMaxAge } =
      await this.agencyLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('agency'), validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'LinkedIn session validated successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.agencyRequestPasswordService.requestPassword(body);
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });
    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['agency'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.agencyRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });
    return {
      message: 'Request password verification successfully',
      token,
      maxAge,
    };
  }

  @Roles(['agency'])
  @AuthStates(['request-password-verified'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorPasswordGuard,
  )
  @Post('update-password')
  async updatePassword(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('agency'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: AgencyDto,
  ): Promise<MessageDto> {
    await this.agencyProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('organization')
  async getOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<OrganizationEntity> {
    return this.agencyOrganizationService.getOrganization(session);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('organization')
  async createOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.createOrganization(session, body);
    return { message: 'Organization created successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('organization')
  async updateOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.updateOrganization(session, body);
    return { message: 'Organization updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('organization/members')
  async getMembers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      search?: string;
      page?: number;
      limit?: number;
      sort?: string;
      sortBy?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<AgencyEntity[]> {
    return this.agencyOrganizationService.getMembers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('organization/members/count')
  async countMembers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      search?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<number> {
    return this.agencyOrganizationService.countMembers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('organization/members/invite')
  async inviteMember(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      username: string;
      role: 'manager' | 'recruiter' | 'member';
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.inviteMember(session, body);
    return { message: 'Member invited successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('organization/members/:id')
  async updateMemberRole(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      roles: {
        role: 'manager' | 'recruiter' | 'member';
      }[];
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.updateMemberRole(
      session,
      Number(id),
      body.roles,
    );
    return { message: 'Member role updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('organization/members')
  async removeMember(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.removeMember(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Members removed successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('developers')
  async getDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<DeveloperEntity[]> {
    return this.agencyDevelopersService.getDevelopers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorUsernameGuard,
    AgencyRolesGuard,
  )
  @Post('developers')
  async inviteDeveloper(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: InvitedDeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.inviteDeveloper(session, body);
    return { message: 'Developer invited successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('developers')
  async reinviteDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.reinviteDevelopers(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Developers reinvited successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('developers')
  async deleteDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.deleteDevelopers(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Developers deleted successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('developers/count')
  async countDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<number> {
    return this.agencyDevelopersService.countDevelopers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('developers/:id')
  async getDeveloper(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<DeveloperEntity> {
    return this.agencyDevelopersService.getDeveloper(session, Number(id));
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('developers/:id')
  async saveDeveloperProfile(
    @Param('id') id: string,
    @Body() body: DeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDeveloperProfileService.saveProfile(Number(id), body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('tests')
  async getTests(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('search') search: string,
  ): Promise<OrganizationTestEntity[]> {
    return this.agencyTestService.getTests(session, search);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('tests/create')
  async createTest(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: AgencyTestDto,
  ): Promise<MessageDto> {
    const test = await this.agencyTestService.createTest(session, body);
    return { message: 'Test saved successfully', data: test.id };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('tests/files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadTestFiles(
    @Query('testId') testId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.agencyTestService.uploadTestFiles(testId, files);
    return { message: 'Test saved successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('tests/:id')
  async getTest(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<OrganizationTestEntity> {
    return this.agencyTestService.getTest(session, Number(id));
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('tests/:id')
  async updateTest(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body() body: AgencyTestDto,
  ): Promise<MessageDto> {
    const test = await this.agencyTestService.updateTest(
      session,
      Number(id),
      body,
    );
    return { message: 'Test updated successfully', data: test.id };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('tests/:id')
  async deleteTest(@Param('id') id: string): Promise<MessageDto> {
    await this.agencyTestService.deleteTest(Number(id));
    return { message: 'Test deleted successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/jobs')
  async listMatchedJobs(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('pipelineId') pipelineId: string,
    @Query('term') term: string,
  ): Promise<ClientJobEntity[]> {
    return this.agencyHiringService.listMatchedJobs(
      session,
      Number(pipelineId),
      term,
    );
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/jobs/pipelines')
  async getJobPipelines(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('jobId') jobId: string,
  ): Promise<PipelineEntity[]> {
    return this.agencyHiringService.getJobPipelines(session, Number(jobId));
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('hiring/jobs/pipelines')
  async addPipelineToJob(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('jobId') jobId: string,
    @Body()
    body: {
      pipeline: number;
      candidates: number[];
    },
  ): Promise<MessageDto> {
    await this.agencyHiringService.addPipelineToJob(
      session,
      Number(jobId),
      Number(body.pipeline),
      body.candidates.map(Number),
    );

    return { message: 'Pipeline added to job successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('hiring/jobs/pipelines')
  async removePipelineFromJob(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('jobId') jobId: string,
    @Query('pipelineId') pipelineId: string,
  ): Promise<MessageDto> {
    await this.agencyHiringService.removePipelineFromJob(
      session,
      Number(jobId),
      Number(pipelineId),
    );
    return { message: 'Pipeline removed from job successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/pipelines')
  async getPipelines(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<PipelineEntity[]> {
    return this.agencyHiringService.getPipelines(session);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/pipelines/finished')
  async getFinishedPipelines(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<PipelineEntity[]> {
    return this.agencyHiringService.getFinishedPipelines(session);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/pipelines')
  async createPipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: any,
  ): Promise<MessageDto> {
    await this.agencyHiringService.createPipeline(session, body);
    return { message: 'Pipeline created successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/pipelines/:id')
  async getPipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<PipelineEntity> {
    return this.agencyHiringService.getPipeline(session, Number(id));
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('hiring/pipelines/:id/finish')
  async finishPipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyHiringService.finishPipeline(session, Number(id));
    return { message: 'Pipeline finished successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('hiring/pipelines/:id/resume')
  async resumePipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyHiringService.resumePipeline(session, Number(id));
    return { message: 'Pipeline resumed successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('hiring/pipelines/:id')
  async deletePipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyHiringService.deletePipeline(session, Number(id));
    return { message: 'Pipeline deleted successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/pipelines/:id/candidates')
  async getPipelineCandidates(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Query('jobId') jobId: string,
  ): Promise<PipelineCandidateEntity[]> {
    return this.agencyHiringService.getPipelineCandidates(
      session,
      Number(id),
      Number(jobId),
    );
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/pipelines/:id/candidates/resync')
  async resyncCandidatesInPipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyHiringService.resyncCandidatesInPipeline(
      session,
      Number(id),
    );
    return { message: 'Candidates resynced successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/pipelines/:id/candidates/:candidateId')
  async getCandidate(
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateEntity> {
    return this.agencyHiringService.getCandidate(
      Number(pipelineId),
      Number(candidateId),
    );
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('hiring/pipelines/:id/candidates/:candidateId')
  async updateCandidateStatus(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    // @Query('status') status: AgencyPipelineCandidateStatusEntity['status'],
    @Body()
    body: {
      status: PipelineCandidateStatusEntity['status'];
      message?: string;
    },
  ): Promise<MessageDto> {
    const note = await this.agencyHiringActionService.updateCandidateStatus(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.status,
      body.message,
    );
    return {
      message: 'Candidate status updated successfully',
      data: note,
    };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/pipelines/:id/candidates/:candidateId/notes')
  async addCandidateNote(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { message: string },
  ): Promise<MessageDto> {
    const note = await this.agencyHiringActionService.addCandidateNote(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.message,
    );
    return { message: 'Note added successfully', data: note };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('hiring/pipelines/:id/candidates/:candidateId/notes/:noteId')
  async deleteCandidateNote(
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Param('noteId') noteId: string,
  ): Promise<MessageDto> {
    await this.agencyHiringActionService.deleteCandidateNote(
      Number(pipelineId),
      Number(candidateId),
      Number(noteId),
    );
    return { message: 'Note deleted successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @UseInterceptors(FilesInterceptor('files', 10))
  @Post('hiring/pipelines/:id/candidates/:candidateId/files')
  async uploadNoteFiles(
    @Query('noteId') noteId: number,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.agencyHiringActionService.uploadNoteFiles(
      Number(pipelineId),
      Number(candidateId),
      Number(noteId),
      files,
    );
    return { message: 'Note files uploaded successfully', data: files };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/candidates')
  async getCandidates(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('pipelineId') pipelineId: string,
    @Query('term') term: string,
  ): Promise<DeveloperEntity[]> {
    return this.agencyHiringService.getCandidates(
      session,
      Number(pipelineId),
      term,
    );
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('hiring/candidates/:candidateId/jobs')
  async listAvailableJobsForCandidate(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Query('pipelineId') pipelineId: string,
  ): Promise<ClientJobEntity[]> {
    return this.agencyHiringService.listAvailableJobsForCandidate(
      session,
      Number(pipelineId),
      Number(candidateId),
    );
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/candidates/:candidateId')
  async addCandidateToPipeline(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body() body: { job: number; pipeline: number },
  ): Promise<MessageDto> {
    await this.agencyHiringService.addCandidateToPipeline(
      session,
      Number(body.pipeline),
      Number(body.job),
      Number(candidateId),
    );
    return { message: 'Candidate added to pipeline successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/candidates/:candidateId/reached-out')
  async sendReachedOutEmail(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      message: {
        body: string;
        jobLink: string;
      };
    },
  ): Promise<MessageDto> {
    await this.agencyHiringActionService.sendReachedOutEmail(
      session,
      Number(candidateId),
      body.message,
    );
    return { message: 'Reached out email sent successfully' };
  }

  // @Roles(['agency'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  // @AuthStates(['signin'])
  // @UseGuards(
  //   HeaderGuard,
  //   SessionGuard,
  //   RolesGuard,
  //   AuthStateGuard,
  //   AgencyRolesGuard,
  // )
  // @Post('hiring/candidates/:candidateId/schedule-screening')
  // async scheduleScreening(
  //   @Session('agency')
  //   session: SessionEntity & {
  //     user: UserEntity<AgencyEntity>;
  //   },
  //   @Param('candidateId') candidateId: string,
  //   @Body()
  //   body: {
  //     schedule: {
  //       date: Date;
  //       time: string;
  //       timezone: string;
  //       method: 'phone' | 'video';
  //       link: string;
  //     };
  //   },
  // ): Promise<MessageDto> {
  //   await this.agencyHiringActionService.scheduleScreening(
  //     session,
  //     Number(candidateId),
  //     body.schedule,
  //   );
  //   return { message: 'Screening scheduled successfully' };
  // }

  // @Roles(['agency'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  // @AuthStates(['signin'])
  // @UseGuards(
  //   HeaderGuard,
  //   SessionGuard,
  //   RolesGuard,
  //   AuthStateGuard,
  //   AgencyRolesGuard,
  // )
  // @Put('hiring/candidates/:candidateId/schedule-screening/:scheduleId')
  // async updateScreeningSchedule(
  //   @Session('agency')
  //   session: SessionEntity & {
  //     user: UserEntity<AgencyEntity>;
  //   },
  //   @Param('candidateId') candidateId: string,
  //   @Param('scheduleId') scheduleId: string,
  //   @Body()
  //   body: {
  //     schedule: {
  //       date: Date;
  //       time: string;
  //       timezone: string;
  //       method: 'phone' | 'video';
  //       link: string;
  //     };
  //   },
  // ): Promise<MessageDto> {
  //   await this.agencyHiringActionService.updateScreeningSchedule(
  //     session,
  //     Number(candidateId),
  //     Number(scheduleId),
  //     body.schedule,
  //   );
  //   return { message: 'Screening schedule updated successfully' };
  // }

  // @Roles(['agency'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  // @AuthStates(['signin'])
  // @UseGuards(
  //   HeaderGuard,
  //   SessionGuard,
  //   RolesGuard,
  //   AuthStateGuard,
  //   AgencyRolesGuard,
  // )
  // @Post('hiring/candidates/:candidateId/skill-test')
  // async scheduleSkillTest(
  //   @Session('agency')
  //   session: SessionEntity & {
  //     user: UserEntity<AgencyEntity>;
  //   },
  //   @Param('candidateId') candidateId: string,
  //   @Body()
  //   body: {
  //     schedule: {
  //       date: Date;
  //       testId: number;
  //     };
  //   },
  // ): Promise<MessageDto> {
  //   await this.agencyHiringActionService.scheduleSkillTest(
  //     session,
  //     Number(candidateId),
  //     body.schedule,
  //   );
  //   return { message: 'Skill test scheduled successfully' };
  // }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/candidates/:candidateId/shortlisted')
  async sendShortlistedEmail(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      message: {
        body: string;
        jobLink: string;
      };
    },
  ): Promise<MessageDto> {
    await this.agencyHiringActionService.sendShortlistedEmail(
      session,
      Number(candidateId),
      body.message,
    );
    return { message: 'Shortlisted email sent successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('hiring/candidates/:candidateId/rejected')
  async sendRejectedEmail(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      message: {
        body: string;
        jobLink: string;
      };
    },
  ): Promise<MessageDto> {
    await this.agencyHiringActionService.sendRejectedEmail(
      session,
      Number(candidateId),
      body.message,
    );
    return { message: 'Rejected email sent successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('schedules')
  async getSchedules(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      types: string;
      agency_ids?: string;
      start_at: Date;
      end_at: Date;
      filter?: string;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.agencyScheduleService.getSchedules(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('schedules/:id')
  async getSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.agencyScheduleService.getSchedule(session, Number(id));
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('schedules')
  async createSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      type: ScheduleEntity['type'];
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.createSchedule(session, body);
    return { message: 'Schedule created successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('schedules/:id')
  async updateSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateSchedule(session, Number(id), body);
    return { message: 'Schedule updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('schedules/:id/available-slots')
  async updateScheduleAvailableSlots(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateScheduleAvailableSlots(
      session,
      Number(id),
      body.available_slots,
    );
    return { message: 'Schedule available slots updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('schedules/:id')
  async deleteSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyScheduleService.deleteSchedule(session, Number(id));
    return { message: 'Schedule deleted successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('schedules/:id/screening/:candidateId')
  async scheduleScreening(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.scheduleScreening(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Screening scheduled successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('schedules/:id/screening/:candidateId/:screeningId')
  async updateScreening(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('screeningId') screeningId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateScreening(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(screeningId),
      body,
    );
    return { message: 'Screening schedule updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('schedules/:id/test-delivery/:candidateId')
  async scheduleTestDelivery(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      method: 'upload' | 'deploy' | 'repository';
      testId: number;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.scheduleTestDelivery(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Test delivery scheduled successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('schedules/:id/test-delivery/:candidateId/:testId')
  async updateTestDelivery(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('testId') testId: string,
    @Body()
    body: {
      method: 'upload' | 'deploy' | 'repository';
      testId: number;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateTestDelivery(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(testId),
      body,
    );
    return { message: 'Test delivery schedule updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('employees')
  async getEmployees(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      page?: number;
      limit?: number;
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<ClientJobEntity[]> {
    return this.agencyEmployeesService.getEmployees(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('employees/count')
  async countEmployees(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<number> {
    return this.agencyEmployeesService.countEmployees(session, filters);
  }
}
