import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { MessageDto } from 'src/dtos/response.dtos';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { DeveloperHiringActionService } from './developer-hiring-action.service';
import { DeveloperHiringService } from './developer-hiring.service';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';

@Controller('api/developer/hiring')
export class DeveloperHiringController {
  constructor(
    private readonly developerHiringService: DeveloperHiringService,
    private readonly developerHiringActionService: DeveloperHiringActionService,
  ) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('candidates')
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
  @Get('candidates/:candidateId')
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
  @Get('candidates/jobs/:jobId')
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
  @Get('candidates/:candidateId/logs/:logId')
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
  @Get('candidates/:candidateId/calendar')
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
  @Get('candidates/:candidateId/msisdn')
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
  @Post('candidates/:candidateId/msisdn')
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
  @Get('candidates/:candidateId/jobs/:jobId')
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
  @Get('tests')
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
  @Get('tests/:testId')
  async fetchTest(
    @Param('testId') testId: string,
  ): Promise<OrganizationTestEntity> {
    return this.developerHiringService.fetchTest(Number(testId));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:testId/:jobId/:candidateId/submissions')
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
  @Post('candidates/:candidateId/submit-test')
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
}
