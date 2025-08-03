import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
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
import { FilesInterceptor } from '@nestjs/platform-express';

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
  @Get('tests/:testId')
  async fetchTest(
    @Param('testId') testId: string,
    @Query('candidate') candidateId: string,
  ): Promise<OrganizationTestEntity> {
    return this.developerHiringService.fetchTest(
      Number(testId),
      Number(candidateId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/:testId/submit')
  async submitTestHiring(
    @Param('testId') testId: string,
    @Query('candidate') candidateId: string,
    @Body()
    body: {
      submission: {
        repo_link?: string;
        app_link?: string;
        file_link?: string;
        note?: string;
      };
    },
  ): Promise<MessageDto> {
    await this.developerHiringActionService.submitTest(
      Number(testId),
      Number(candidateId),
      body.submission,
    );

    return { message: 'Test submitted successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/:testId/files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async submitTestFiles(
    @Param('testId') testId: string,
    @Query('candidate') candidateId: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    const fileLocation =
      await this.developerHiringActionService.submitTestFiles(
        Number(testId),
        Number(candidateId),
        files,
      );

    return { message: 'Test submitted successfully', data: fileLocation };
  }
}
