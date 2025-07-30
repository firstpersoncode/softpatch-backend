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
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { ClientAuthService } from './client-auth.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { ClientRequestPasswordService } from './client-request-password.service';
import { ClientJobDto, JobsFiltersDto, ProfileDto } from './client.dtos';
import { ClientProfileService } from './client-profile.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { ClientJobService } from './client-job.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ClientGoogleAuthService } from './client-google-auth.service';
import { ClientLinkedInAuthService } from './client-linkedin-auth.service';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { ClientHiringService } from './client-hiring.service';
import { ClientHiringActionService } from './client-hiring-action.service';
import { PipelineEntity } from 'src/entities/pipeline/pipeline.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { ClientEmployeesService } from './client-employees.service';
import { DeveloperEmploymentEntity } from 'src/entities/developer/developer_employment.entity';
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { ClientScheduleService } from './client-schedule.service';

@Controller('api/client')
export class ClientController {
  constructor(
    private readonly clientAuthService: ClientAuthService,
    private readonly clientRequestPasswordService: ClientRequestPasswordService,
    private readonly clientProfileService: ClientProfileService,
    private readonly clientJobService: ClientJobService,
    private readonly clientGoogleAuthService: ClientGoogleAuthService,
    private readonly clientLinkedInAuthService: ClientLinkedInAuthService,
    private readonly clientHiringService: ClientHiringService,
    private readonly clientHiringActionService: ClientHiringActionService,
    private readonly clientEmployeesService: ClientEmployeesService,
    private readonly clientScheduleService: ClientScheduleService,
  ) {}

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    const { token, maxAge } = await this.clientAuthService.signUp(body);

    res.cookie(getCookieName('client'), token, {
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
    const { token, maxAge } = await this.clientAuthService.signIn(body);

    res.cookie(getCookieName('client'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientAuthService.signOut(session);
    res.clearCookie(getCookieName('client'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.clientGoogleAuthService.initiateGoogleAuth();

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
      await this.clientGoogleAuthService.handleGoogleCallback(code);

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
      await this.clientGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('client'), validatedToken, {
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
      await this.clientLinkedInAuthService.initiateLinkedInAuth();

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
      await this.clientLinkedInAuthService.handleLinkedInCallback(code);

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
      await this.clientLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('client'), validatedToken, {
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
      await this.clientRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('client'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['client'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.clientRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('client'), token, {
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

  @Roles(['client'])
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
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('client'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ProfileDto,
  ): Promise<MessageDto> {
    await this.clientProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs')
  async getJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<ClientJobEntity[]> {
    return this.clientJobService.getJobs(session, filters);
  }

  // delete bulk jobs endpoint
  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('jobs')
  async deleteJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.clientJobService.deleteJobs(session, ids.split(',').map(Number));
    return { message: 'Jobs deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/count')
  async countJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<number> {
    return this.clientJobService.countJobs(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('jobs/create')
  async createJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    const test = await this.clientJobService.createJob(session, body);
    return { message: 'Job saved successfully', data: test.id };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('jobs/files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadJobFile(
    @Query('jobId') jobId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.clientJobService.uploadJobFile(jobId, files);
    return { message: 'Job Files saved successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/:id')
  async getJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<ClientJobEntity> {
    return this.clientJobService.getJob(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('jobs/:id')
  async updateJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    await this.clientJobService.updateJob(session, Number(id), body);
    return { message: 'Job updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines')
  async getPipelines(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<PipelineEntity[]> {
    return this.clientHiringService.getPipelines(session);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines/finished')
  async getFinishedPipelines(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<PipelineEntity[]> {
    return this.clientHiringService.getFinishedPipelines(session);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines/:id')
  async getPipeline(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<PipelineEntity> {
    return this.clientHiringService.getPipeline(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines/:id/candidates')
  async getPipelineCandidates(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Query('jobId') jobId: string,
  ): Promise<PipelineCandidateEntity[]> {
    return this.clientHiringService.getPipelineCandidates(
      session,
      Number(id),
      Number(jobId),
    );
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines/:id/candidates/:candidateId')
  async getCandidate(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateEntity> {
    return this.clientHiringService.getCandidate(
      Number(id),
      Number(candidateId),
    );
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('hiring/pipelines/:id/candidates/:candidateId')
  async updateCandidateStatus(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    const note = await this.clientHiringActionService.updateCandidateStatus(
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

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('hiring/pipelines/:id/candidates/:candidateId/notes')
  async addCandidateNote(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { message: string },
  ): Promise<MessageDto> {
    const note = await this.clientHiringActionService.addCandidateNote(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.message,
    );
    return { message: 'Note added successfully', data: note };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('hiring/pipelines/:id/candidates/:candidateId/notes/:noteId')
  async deleteCandidateNote(
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Param('noteId') noteId: string,
  ): Promise<MessageDto> {
    await this.clientHiringActionService.deleteCandidateNote(
      Number(pipelineId),
      Number(candidateId),
      Number(noteId),
    );
    return { message: 'Note deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @UseInterceptors(FilesInterceptor('files', 10))
  @Post('hiring/pipelines/:id/candidates/:candidateId/files')
  async uploadNoteFiles(
    @Query('noteId') noteId: number,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.clientHiringActionService.uploadNoteFiles(
      Number(pipelineId),
      Number(candidateId),
      Number(noteId),
      files,
    );
    return { message: 'Note files uploaded successfully', data: files };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/pipelines/:id/candidates/:candidateId/tests')
  async getCandidateTests(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
  ): Promise<OrganizationTestEntity[]> {
    return this.clientHiringService.getCandidateTests(
      Number(pipelineId),
      Number(candidateId),
    );
  }

  // @Roles(['client'])
  // @AuthStates(['signin'])
  // @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  // @Post('hiring/candidates/:candidateId/schedule-interview')
  // async scheduleInterview(
  //   @Session('client')
  //   session: SessionEntity & {
  //     user: UserEntity<ClientEntity>;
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
  //   await this.clientHiringActionService.scheduleInterview(
  //     session,
  //     Number(candidateId),
  //     body.schedule,
  //   );
  //   return { message: 'Interview scheduled successfully' };
  // }

  // @Roles(['client'])
  // @AuthStates(['signin'])
  // @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  // @Put('hiring/candidates/:candidateId/schedule-interview/:scheduleId')
  // async updateInterviewSchedule(
  //   @Session('client')
  //   session: SessionEntity & {
  //     user: UserEntity<ClientEntity>;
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
  //   await this.clientHiringActionService.updateInterviewSchedule(
  //     session,
  //     Number(candidateId),
  //     Number(scheduleId),
  //     body.schedule,
  //   );
  //   return { message: 'Interview schedule updated successfully' };
  // }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('hiring/candidates/:candidateId/onboarding')
  async sendOnboardingEmail(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      message: {
        body: string;
        onBoardingLink: string;
      };
    },
  ): Promise<MessageDto> {
    await this.clientHiringActionService.sendOnboardingEmail(
      session,
      Number(candidateId),
      body.message,
    );
    return { message: 'Onboarding email sent successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('schedules')
  async getSchedules(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query()
    filters: {
      types?: string;
      agency_ids?: string;
      start_at: Date;
      end_at: Date;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.clientScheduleService.getSchedules(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('schedules/:id')
  async getSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.clientScheduleService.getSchedule(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('schedules')
  async createSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.createSchedule(session, body);
    return { message: 'Schedule created successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('schedules/:id')
  async updateSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.updateSchedule(session, Number(id), body);
    return { message: 'Schedule updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('schedules/:id/available-slots')
  async updateScheduleAvailableSlots(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.clientScheduleService.updateScheduleAvailableSlots(
      session,
      Number(id),
      body.available_slots,
    );
    return { message: 'Schedule available slots updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('schedules/:id')
  async deleteSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.clientScheduleService.deleteSchedule(session, Number(id));
    return { message: 'Schedule deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('schedules/:id/interview/:candidateId')
  async scheduleInterview(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.scheduleInterview(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Interview scheduled successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('schedules/:id/interview/:candidateId/:interviewId')
  async updateInterviewSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('interviewId') interviewId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.clientScheduleService.updateInterviewSchedule(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(interviewId),
      body,
    );
    return { message: 'Interview schedule updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('employees')
  async getEmployees(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    return this.clientEmployeesService.getEmployees(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('employees/count')
  async countEmployees(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    return this.clientEmployeesService.countEmployees(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('employees/:id')
  async getEmployeeDetails(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<DeveloperEmploymentEntity> {
    return this.clientEmployeesService.getEmployeeDetails(session, Number(id));
  }
}
