import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { AssessmentEntity } from 'src/entities/assessment/assessment.entity';
import { AssessmentService } from './assessment.service';

@Controller('api/assessment')
export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}

  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('scheduled')
  async getScheduledAssessment(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query('schedule') scheduleId: string,
    @Query('candidate') candidateId: string,
  ): Promise<AssessmentEntity> {
    return this.assessmentService.getScheduledAssessment(
      session,
      Number(scheduleId),
      Number(candidateId),
    );
  }
}
