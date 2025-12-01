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
import { TokenEntity } from 'src/entities/token.entity';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import {
  RecruiterAssessmentService,
  AssessmentDto,
  AssessmentFiltersDto,
} from './recruiter-assessment.service';
import { AssessmentEntity } from 'src/entities/assessment/assessment.entity';
import { AssessmentLabelEntity } from 'src/entities/assessment/assessment_label.entity';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('api/recruiter/assessment')
export class RecruiterAssessmentController {
  constructor(
    private readonly recruiterAssessmentService: RecruiterAssessmentService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getAssessments(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: AssessmentFiltersDto,
  ): Promise<AssessmentEntity[]> {
    return this.recruiterAssessmentService.getAssessments(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('count')
  async countAssessments(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: AssessmentFiltersDto,
  ): Promise<number> {
    return this.recruiterAssessmentService.countAssessments(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('labels')
  async getAssessmentLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<AssessmentLabelEntity[]> {
    return this.recruiterAssessmentService.getAssessmentLabels(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post()
  async createAssessment(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    assessment: AssessmentDto,
  ): Promise<MessageDto> {
    const newAssessment =
      await this.recruiterAssessmentService.createAssessment(
        session,
        assessment,
      );
    return { message: 'Assessment created successfully.', data: newAssessment };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put()
  async updateAssessment(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    assessment: AssessmentDto,
  ): Promise<MessageDto> {
    const updatedAssessment =
      await this.recruiterAssessmentService.updateAssessment(
        session,
        assessment,
      );
    return {
      message: 'Assessment updated successfully.',
      data: updatedAssessment,
    };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Delete(':id')
  async deleteAssessment(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id')
    assessmentId: string,
  ): Promise<MessageDto> {
    await this.recruiterAssessmentService.deleteAssessment(
      session,
      Number(assessmentId),
    );
    return { message: 'Assessment deleted successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id')
  async getAssessmentById(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') assessmentId: string,
  ): Promise<AssessmentEntity> {
    return this.recruiterAssessmentService.getAssessmentById(
      session,
      Number(assessmentId),
    );
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post(':id/file')
  async uploadAssessmentFile(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @UploadedFiles() files: Array<any>,
    @Param('id') assessmentId: string,
  ): Promise<MessageDto> {
    await this.recruiterAssessmentService.uploadAssessmentFile(
      session,
      Number(assessmentId),
      files[0],
    );
    return { message: 'Assessment file uploaded successfully' };
  }
}
