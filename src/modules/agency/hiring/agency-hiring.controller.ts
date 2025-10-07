import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AgencyHiringService } from './agency-hiring.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { PipelineEntity } from 'src/entities/pipeline/pipeline.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { AgencyHiringActionService } from './agency-hiring-action.service';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
import { PipelineCandidateNoteEntity } from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { ScheduleSlotEntity } from 'src/entities/schedule/schedule_slot.entity';

@Controller('api/agency/hiring')
export class AgencyHiringController {
  constructor(
    private readonly agencyHiringService: AgencyHiringService,
    private readonly agencyHiringActionService: AgencyHiringActionService,
  ) {}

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
  @Get('jobs')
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
  @Get('jobs/pipelines')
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
  @Put('jobs/pipelines')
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
  @Delete('jobs/pipelines')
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
  @Get('pipelines')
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
  @Get('pipelines/finished')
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
  @Post('pipelines')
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
  @Get('pipelines/:id')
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
  @Put('pipelines/:id/finish')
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
  @Put('pipelines/:id/resume')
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
  @Delete('pipelines/:id')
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
  @Get('pipelines/:id/candidates')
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
  @Post('pipelines/:id/candidates/resync')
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
  @Get('pipelines/:id/candidates/:candidateId')
  async getCandidate(
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateEntity> {
    return this.agencyHiringService.getCandidate(
      Number(pipelineId),
      Number(candidateId),
    );
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/logs')
  async getCandidateLogs(
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateStatusEntity[]> {
    return this.agencyHiringService.getCandidateLogs(Number(candidateId));
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/notes')
  async getCandidateNotes(
    @Param('candidateId') candidateId: string,
  ): Promise<PipelineCandidateNoteEntity[]> {
    return this.agencyHiringService.getCandidateNotes(Number(candidateId));
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/schedules')
  async getCandidateSchedules(
    @Param('candidateId') candidateId: string,
  ): Promise<ScheduleSlotEntity[]> {
    return this.agencyHiringService.getCandidateSchedules(Number(candidateId));
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/score')
  async getCandidateScore(
    @Param('candidateId') candidateId: string,
  ): Promise<number> {
    return this.agencyHiringService.getCandidateScore(Number(candidateId));
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/details')
  async getCandidateDetails(
    @Param('candidateId') candidateId: string,
  ): Promise<DeveloperEntity> {
    return this.agencyHiringService.getCandidateDetails(Number(candidateId));
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get('candidates/:candidateId/job')
  async getCandidateJobDetails(
    @Param('candidateId') candidateId: string,
  ): Promise<ClientJobEntity> {
    return this.agencyHiringService.getCandidateJobDetails(Number(candidateId));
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
  @Put('pipelines/:id/candidates/:candidateId')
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
  @Post('pipelines/:id/candidates/:candidateId/notes')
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
  @Delete('pipelines/:id/candidates/:candidateId/notes/:noteId')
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
  @Post('pipelines/:id/candidates/:candidateId/files')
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
  @Get('candidates')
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
  @Get('candidates/:candidateId/jobs')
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
  @Post('candidates/:candidateId')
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
  @Post('candidates/:candidateId/reached-out')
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
  // @Post('candidates/:candidateId/schedule-screening')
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
  // @Put('candidates/:candidateId/schedule-screening/:scheduleId')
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
  // @Post('candidates/:candidateId/skill-test')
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
  @Post('candidates/:candidateId/shortlisted')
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
  @Post('candidates/:candidateId/rejected')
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
}
