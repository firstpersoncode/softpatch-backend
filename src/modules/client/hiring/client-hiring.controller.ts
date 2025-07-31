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
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ClientHiringService } from './client-hiring.service';
import { PipelineEntity } from 'src/entities/pipeline/pipeline.entity';
import { PipelineCandidateEntity } from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { ClientHiringActionService } from './client-hiring-action.service';

@Controller('api/client/hiring')
export class ClientHiringController {
  constructor(
    private readonly clientHiringService: ClientHiringService,
    private readonly clientHiringActionService: ClientHiringActionService,
  ) {}

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('pipelines')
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
  @Get('pipelines/finished')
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
  @Get('pipelines/:id')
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
  @Get('pipelines/:id/candidates')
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
  @Get('pipelines/:id/candidates/:candidateId')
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
  @Put('pipelines/:id/candidates/:candidateId')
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
  @Post('pipelines/:id/candidates/:candidateId/notes')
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
  @Delete('pipelines/:id/candidates/:candidateId/notes/:noteId')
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
  @Post('pipelines/:id/candidates/:candidateId/files')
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
  @Get('pipelines/:id/candidates/:candidateId/tests')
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
  // @Post('candidates/:candidateId/schedule-interview')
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
  // @Put('candidates/:candidateId/schedule-interview/:scheduleId')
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
  @Post('candidates/:candidateId/onboarding')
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
}
