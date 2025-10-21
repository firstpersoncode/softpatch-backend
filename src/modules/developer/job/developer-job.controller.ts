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
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { DeveloperJobService } from './developer-job.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { MessageDto } from 'src/dtos/response.dtos';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('api/developer/jobs')
export class DeveloperJobController {
  constructor(private readonly developerJobService: DeveloperJobService) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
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
    return this.developerJobService.fetchJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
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
    return this.developerJobService.countJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':jobId')
  async fetchJob(@Param('jobId') jobId: string): Promise<ClientJobEntity> {
    return this.developerJobService.fetchJob(Number(jobId));
  }

  @UseGuards(HeaderGuard)
  @Get(':jobId/public')
  async fetchJobPublic(
    @Param('jobId') jobId: string,
  ): Promise<ClientJobEntity> {
    return this.developerJobService.fetchJobPublic(Number(jobId));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post(':jobId/apply')
  async applyToJob(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('jobId') jobId: string,
    @Body()
    body: {
      name: string;
      phonenumber: string;
      dob: string;
      country: string;
      resumeFileName: string;
      coverLetter?: string;
      notice_period_number: string;
      notice_period_label: string;
      expected_salary_min: string;
      expected_salary_max: string;
    },
  ): Promise<MessageDto> {
    const resumeNoteIds = await this.developerJobService.applyToJob(
      session,
      Number(jobId),
      body,
    );
    return { message: 'Job applied successfully', data: resumeNoteIds };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post(':jobId/apply/resume')
  async uploadResumeFile(
    @Query('noteIds') noteIds: string,
    @Param('jobId') jobId: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.developerJobService.uploadResumeFile(
      Number(jobId),
      noteIds.split(',').map((id) => Number(id.trim())),
      files[0],
    );
    return { message: 'Resume file uploaded successfully' };
  }
}
