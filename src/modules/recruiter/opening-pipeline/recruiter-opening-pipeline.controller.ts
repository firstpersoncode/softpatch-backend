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
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { MessageDto } from 'src/dtos/response.dtos';
import { RecruiterOpeningPipelineService } from './recruiter-opening-pipeline.service';
import { OpeningCandidateEntity } from 'src/entities/opening/opening_candidate.entity';
import { OpeningCandidateLabelEntity } from 'src/entities/opening/opening_candidate_label.entity';
import { RecruiterTalentGroupEntity } from 'src/entities/recruiter/recruiter_talent_group.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { OpeningCandidateScheduleEntity } from 'src/entities/opening/opening_candidate_schedule.entity';
import { OpeningPipelineEntity } from 'src/entities/opening/opening_pipeline.entity';

@Controller('api/recruiter/opening-pipeline')
export class RecruiterOpeningPipelineController {
  constructor(
    private readonly recruiterOpeningPipelineService: RecruiterOpeningPipelineService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('schedules')
  async getPipelineSchedules(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: { start_date: string; end_date: string },
  ): Promise<OpeningCandidateScheduleEntity[]> {
    return this.recruiterOpeningPipelineService.getPipelineSchedules(
      session,
      filters,
    );
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('opening/:openingId')
  async getPipelineByOpeningId(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('openingId') openingId: string,
  ): Promise<OpeningPipelineEntity> {
    return this.recruiterOpeningPipelineService.getPipelineByOpeningId(
      session,
      Number(openingId),
    );
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id/candidates')
  async getOpeningPipelineCandidates(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: { labels: string; groups: string },
    @Param('id') pipelineId: string,
  ): Promise<OpeningCandidateEntity[]> {
    return this.recruiterOpeningPipelineService.getOpeningPipelineCandidates(
      session,
      filters,
      Number(pipelineId),
    );
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id/labels')
  async getOpeningPipelineLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
  ): Promise<OpeningCandidateLabelEntity[]> {
    return this.recruiterOpeningPipelineService.getOpeningPipelineLabels(
      session,
      Number(pipelineId),
    );
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id/groups')
  async getOpeningPipelineGroups(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
  ): Promise<RecruiterTalentGroupEntity[]> {
    return this.recruiterOpeningPipelineService.getOpeningPipelineGroups(
      session,
      Number(pipelineId),
    );
  }

  /** ======================== ACTIONS ======================== */

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post()
  async createOpeningPipeline(
    @Body()
    opening: {
      id: number;
      start_date: string;
      end_date?: string;
    },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.createOpeningPipeline(opening);
    return { message: 'Opening Pipeline created successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id/finish')
  async finishOpeningPipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.finishOpeningPipeline(
      session,
      Number(pipelineId),
    );

    return { message: 'Opening finished successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/dates')
  async updateOpeningPipelineDates(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Body()
    data: {
      start_date: string;
      end_date?: string;
    },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.updateOpeningPipelineDates(
      session,
      Number(pipelineId),
      data,
    );
    return { message: 'Opening Pipeline updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post(':id/candidate/add')
  async addTalentsAsCandidatePipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Body() body: { talents: number[] },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.addTalentsAsCandidatePipeline(
      session,
      Number(pipelineId),
      body.talents,
    );
    return { message: 'Talent(s) added successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/accept')
  async acceptCandidatesPipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Body() body: { candidates: number[] },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.acceptCandidatesPipeline(
      session,
      Number(pipelineId),
      body.candidates,
    );
    return { message: 'Candidate(s) accepted successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/reject')
  async rejectCandidatesPipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Body() body: { candidates: number[] },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.rejectCandidatesPipeline(
      session,
      Number(pipelineId),
      body.candidates,
    );
    return { message: 'Candidate(s) rejected successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/:candidateId/status')
  async updateCandidateStatus(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { status: string },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.updateCandidateStatus(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.status,
    );
    return { message: 'Candidate status updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/:candidateId/labels')
  async updateCandidateLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { labels: OpeningCandidateLabelEntity[] },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.updateCandidateLabels(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.labels,
    );
    return { message: 'Candidate labels updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/:candidateId/groups')
  async updateCandidateGroups(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { groups: RecruiterTalentGroupEntity[] },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.updateCandidateGroups(
      session,
      Number(pipelineId),
      Number(candidateId),
      body.groups,
    );
    return { message: 'Candidate groups updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post(':id/candidate/:candidateId/note')
  async addCandidateNote(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body() body: { note: string; send_email: boolean },
  ): Promise<MessageDto> {
    const { note } =
      await this.recruiterOpeningPipelineService.addCandidateNote(
        session,
        Number(pipelineId),
        Number(candidateId),
        body,
      );
    return { message: 'Candidate note added successfully.', data: note };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post(':id/candidate/:candidateId/note/:noteId/file')
  async uploadCandidateNoteFile(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Param('noteId') noteId: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.uploadCandidateNoteFile(
      session,
      Number(pipelineId),
      Number(candidateId),
      Number(noteId),
      files[0],
    );
    return { message: 'Candidate note file uploaded successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post(':id/candidate/:candidateId/schedule')
  async addCandidateSchedule(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      type: string;
      start_date: string;
      end_date: string;
      assessment_id?: number;
    },
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.addCandidateSchedule(
      session,
      Number(pipelineId),
      Number(candidateId),
      body,
    );
    return { message: 'Candidate schedule added successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Delete(':id/candidate/:candidateId/schedule/:scheduleId')
  async cancelCandidateSchedule(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Param('scheduleId') scheduleId: string,
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.cancelCandidateSchedule(
      session,
      Number(pipelineId),
      Number(candidateId),
      Number(scheduleId),
    );
    return { message: 'Candidate schedule cancelled successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put(':id/candidate/:candidateId/schedule/:scheduleId')
  async finishCandidateSchedule(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') pipelineId: string,
    @Param('candidateId') candidateId: string,
    @Param('scheduleId') scheduleId: string,
  ): Promise<MessageDto> {
    await this.recruiterOpeningPipelineService.finishCandidateSchedule(
      session,
      Number(pipelineId),
      Number(candidateId),
      Number(scheduleId),
    );
    return { message: 'Candidate schedule finished successfully.' };
  }
}
