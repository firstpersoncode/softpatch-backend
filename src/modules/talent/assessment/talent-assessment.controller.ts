import { Body, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { TalentAssessmentService } from './talent-assessment.service';
import { AssessmentEntity } from 'src/entities/assessment/assessment.entity';

@Controller('api/talent/assessment')
export class TalentAssessmentController {
  constructor(
    private readonly talentAssessmentService: TalentAssessmentService,
  ) {}

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getRandomAssessment(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query('framework') framework: string,
  ): Promise<AssessmentEntity> {
    return this.talentAssessmentService.getRandomAssessment(
      session.user,
      Number(framework),
    );
  }
}
