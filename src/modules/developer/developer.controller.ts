import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  // Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  DeveloperDto,
  SkillTestResultDto,
  SkillTestWithQuestionsCount,
  TestsFiltersDto,
} from './developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { Session } from 'src/params/session.param';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperGoogleAuthService } from './developer-google-auth.service';
import { DeveloperLinkedInAuthService } from './developer-linkedin-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { DeveloperProfileService } from './developer-profile.service';
import { HeaderGuard } from 'src/guards/header.guard';
// import { ZohoConsumerGuard } from 'src/guards/zoho-consumer.guard';
import { DeveloperTestService } from './developer-test.service';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { Response } from 'express';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { DeveloperTestTakingService } from './developer-test-taking.service';
import { SkillTestTaskQuestionEntity } from 'src/entities/skill-test/skill-test_task-question.entity';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import {
  DeveloperSkillHistoryEntity,
  DeveloperSkillTaskHistoryLogs,
} from 'src/entities/developer/developer_skill-history.entity';
import { SkillTestTaskEntity } from 'src/entities/skill-test/skill-test_task.entity';
import { DeveloperHiringActionService } from './developer-hiring-action.service';
import { DeveloperHiringService } from './developer-hiring.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { DeveloperSettingEntity } from 'src/entities/developer/developer_setting.entity';
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { DeveloperScheduleService } from './developer-schedule.service';
import { DeveloperAgencyTestService } from './developer-agency-test.service';
// import {
//   ContactRef,
//   DeveloperZohoContactDto,
//   QueryContactsDto,
//   // ZohoMiddlewareService,
// } from 'src/services/zoho-middleware.service';

@Controller('api/developer')
export class DeveloperController {
  constructor(
    private readonly developerAuthService: DeveloperAuthService,
    private readonly developerGoogleAuthService: DeveloperGoogleAuthService,
    private readonly developerLinkedInAuthService: DeveloperLinkedInAuthService,
    private readonly developerRequestPasswordService: DeveloperRequestPasswordService,
    private readonly developerProfileService: DeveloperProfileService,
    private readonly developerTestService: DeveloperTestService,
    private readonly developerTestTakingService: DeveloperTestTakingService,
    private readonly developerHiringService: DeveloperHiringService,
    private readonly developerHiringActionService: DeveloperHiringActionService,
    private readonly developerScheduleService: DeveloperScheduleService,
    private readonly developerAgencyTestService: DeveloperAgencyTestService,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<DeveloperEntity>;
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
    const { token, maxAge } = await this.developerAuthService.signUp(body);

    res.cookie(getCookieName('developer'), token, {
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
    const { token, maxAge } = await this.developerAuthService.signIn(body);
    res.cookie(getCookieName('developer'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerAuthService.signOut(session);
    res.clearCookie(getCookieName('developer'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.developerGoogleAuthService.initiateGoogleAuth();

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
      await this.developerGoogleAuthService.handleGoogleCallback(code);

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
      await this.developerGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('developer'), validatedToken, {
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
      await this.developerLinkedInAuthService.initiateLinkedInAuth();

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
      await this.developerLinkedInAuthService.handleLinkedInCallback(code);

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
      await this.developerLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('developer'), validatedToken, {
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
      await this.developerRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('developer'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['developer'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.developerRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('developer'), token, {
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

  @Roles(['developer'])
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
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('developer'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: DeveloperDto,
  ): Promise<MessageDto> {
    await this.developerProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('profile/completion')
  async getCompletion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<{ total: number; missing: { field: string; value: number }[] }> {
    return this.developerProfileService.getCompletion(session);
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('settings')
  async getSetting(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSettingEntity> {
    return this.developerProfileService.getSetting(session);
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('settings')
  async saveSetting(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body()
    body: {
      status: string;
      locations: string[];
      work_setups: string[];
      job_arrangements: string[];
      timezones: string[];
    },
  ): Promise<MessageDto> {
    await this.developerProfileService.saveSetting(session, body);
    return { message: 'Setting saved successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Delete('close')
  async close(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<MessageDto> {
    await this.developerProfileService.close(session);
    return { message: 'Close account successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests')
  async getTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<SkillTestWithQuestionsCount[]> {
    return this.developerTestService.getTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/count')
  async countTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<number> {
    return this.developerTestService.countTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/suggestions')
  async getSuggestedSkills(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    return this.developerTestService.getSuggestedSkills(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/suggestion-skills')
  async getSuggestedSkillTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<SkillTestWithQuestionsCount[]> {
    return this.developerTestService.getSuggestedSkillTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/on-going')
  async getOnGoingTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSkillHistoryEntity[]> {
    return this.developerTestTakingService.getOnGoingTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/results')
  async getResults(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query('testIds') testIds: string,
  ): Promise<SkillTestResultDto> {
    return this.developerTestTakingService.getResults(
      session,
      testIds.split(',').map(Number),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id')
  async getTest(@Param('id') id: string): Promise<SkillTestWithQuestionsCount> {
    return this.developerTestService.getTest(Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/start')
  async startTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestEntity> {
    return this.developerTestTakingService.startTest(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/access')
  async getTakenTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestEntity> {
    return this.developerTestTakingService.getTest(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/:id/log')
  async setLog(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Body() log: DeveloperSkillTaskHistoryLogs,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.setLog(session, Number(id), log);
    return { message: 'Log saved successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/task')
  async getTask(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestTaskEntity | string> {
    return this.developerTestTakingService.getTask(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/history')
  async getHistory(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
  ): Promise<{ answered: any[]; skipped: any[] }> {
    return this.developerTestTakingService.getHistory(
      session,
      Number(id),
      Number(taskId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/question')
  async getQuestion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string | null,
  ): Promise<SkillTestTaskQuestionEntity | string> {
    return this.developerTestTakingService.getQuestion(
      session,
      Number(id),
      Number(taskId),
      questionId ? Number(questionId) : null,
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/question/skip')
  async skipQuestion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.skipQuestion(
      session,
      Number(id),
      Number(taskId),
      Number(questionId),
    );

    return { message: 'Question skipped successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/question/submit')
  async submitAnswer(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string,
    @Query('oid') oid: string,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.submitAnswer(
      session,
      Number(id),
      Number(taskId),
      Number(questionId),
      Number(oid),
    );

    return { message: 'Answer submitted successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id/submit')
  async submitTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    const ids = await this.developerTestTakingService.submitTest(
      session,
      Number(id),
    );

    return { message: 'Test submitted successfully', data: ids };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('agency-tests')
  async getAgencyTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<OrganizationTestEntity[]> {
    return this.developerAgencyTestService.getTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('agency-tests/:id')
  async getAgencyTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<OrganizationTestEntity> {
    return this.developerAgencyTestService.getTest(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs')
  async fetchJobs(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query()
    filters: {
      page: number;
      limit: number;
      frameworks?: string;
      search?: string;
      sortBy?: 'score' | 'updated_at';
    },
  ): Promise<ClientJobEntity[]> {
    return this.developerHiringService.fetchJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/count')
  async countJobs(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query()
    filters: {
      frameworks?: string;
      search?: string;
    },
  ): Promise<number> {
    return this.developerHiringService.countJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/:jobId')
  async fetchJob(@Param('jobId') jobId: string): Promise<ClientJobEntity> {
    return this.developerHiringService.fetchJob(Number(jobId));
  }

  // @UseGuards(ZohoConsumerGuard)
  // @Get('zoho/contacts')
  // async getContacts(@Query() query: QueryContactsDto) {
  //   return this.zohoMiddlewareService.getContacts(query);
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Post('zoho/contacts')
  // async syncContacts(
  //   @Body() body: DeveloperZohoContactDto[],
  // ): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.syncContacts(body);
  //   return { message: 'Zoho contacts sync successfully' };
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Delete('zoho/contacts')
  // async deleteContacts(@Query('refs') refs: string): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.deleteContacts(refs);
  //   return { message: 'Zoho contact references delete successfully' };
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Put('zoho/contacts')
  // async updateContactRefs(@Body() body: ContactRef[]): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.updateContactRefs(body);
  //   return { message: 'Zoho contact refs updated successfully' };
  // }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates')
  async fetchCandidates(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<PipelineCandidateEntity[]> {
    return this.developerHiringService.fetchCandidates(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates/:candidateId')
  async fetchCandidate(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateEntity> {
    return this.developerHiringService.fetchCandidate(
      session,
      Number(candidateId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates/jobs/:jobId')
  async fetchCandidateByJob(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('jobId') jobId: string,
  ): Promise<PipelineCandidateEntity> {
    return this.developerHiringService.fetchCandidateByJob(
      session,
      Number(jobId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates/:candidateId/logs/:logId')
  async fetchCandidateLog(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Param('logId') logId: string,
  ): Promise<PipelineCandidateStatusEntity> {
    return this.developerHiringService.fetchCandidateLog(
      session,
      Number(candidateId),
      Number(logId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, RolesGuard)
  @Get('hiring/candidates/:candidateId/calendar')
  async saveScheduleToCalendar(
    @Param('candidateId') candidateId: string,
  ): Promise<MessageDto> {
    await this.developerHiringActionService.saveScheduleToCalendar(
      Number(candidateId),
    );

    return { message: 'Schedule saved to calendar successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates/:candidateId/msisdn')
  async fetchMsisdn(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('candidateId') candidateId: string,
  ): Promise<string> {
    return this.developerHiringService.fetchMsisdn(
      session,
      Number(candidateId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('hiring/candidates/:candidateId/msisdn')
  async confirmPhoneNumber(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Body() body: { msisdn: string },
  ): Promise<MessageDto> {
    await this.developerHiringActionService.confirmPhoneNumber(
      session,
      Number(candidateId),
      body.msisdn,
    );

    return { message: 'Phone number confirmed successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/candidates/:candidateId/jobs/:jobId')
  async readReachedOutEmail(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('candidateId') candidateId: string,
    @Param('jobId') jobId: string,
  ): Promise<MessageDto> {
    await this.developerHiringActionService.readReachedOutEmail(
      session,
      candidateId === 'NEW' ? null : Number(candidateId),
      Number(jobId),
    );
    return { message: 'Job read successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/tests')
  async fetchTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<Array<OrganizationTestEntity & { deadline: Date | null }>> {
    return this.developerHiringService.fetchTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/tests/:testId')
  async fetchTest(
    @Param('testId') testId: string,
  ): Promise<OrganizationTestEntity> {
    return this.developerHiringService.fetchTest(Number(testId));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('hiring/tests/:testId/:jobId/:candidateId/submissions')
  async fetchTestSubmissions(
    @Param('testId') testId: string,
    @Param('jobId') jobId: string,
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateStatusEntity[]> {
    return this.developerHiringService.fetchTestSubmissions(
      Number(testId),
      Number(jobId),
      Number(candidateId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('hiring/candidates/:candidateId/submit-test')
  async submitTestHiring(
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      submission: {
        test_id: number;
        job_id: number;
        repo_link?: string;
        app_link?: string;
        note?: string;
      };
    },
  ): Promise<MessageDto> {
    await this.developerHiringActionService.submitTest(
      Number(candidateId),
      body.submission,
    );

    return { message: 'Test submitted successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('schedules')
  async fetchSchedules(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.developerScheduleService.getSchedules(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('schedules/:id')
  async fetchSchedule(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.developerScheduleService.getSchedule(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('schedules/:id')
  async bookTimeSlot(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      candidateId: number;
      feedback: {
        msisdn?: string;
        message?: string;
      };
      slot: {
        start_at: Date;
        end_at: Date;
      };
    },
  ): Promise<MessageDto> {
    await this.developerScheduleService.bookTimeSlot(
      session,
      Number(id),
      Number(body.candidateId),
      body.slot,
      body.feedback,
    );

    return { message: 'Time slot booked successfully' };
  }
}
