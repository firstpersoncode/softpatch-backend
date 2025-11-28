import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { OpeningEntity } from 'src/entities/opening/opening.entity';
import {
  OpeningFiltersDto,
  TalentOpeningService,
} from './talent-opening.service';
import { OpeningCandidateEntity } from 'src/entities/opening/opening_candidate.entity';

@Controller('api/talent/opening')
export class TalentOpeningController {
  constructor(private readonly talentOpeningService: TalentOpeningService) {}

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getOpenings(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: OpeningFiltersDto,
  ): Promise<OpeningCandidateEntity[]> {
    return this.talentOpeningService.getOpenings(session, filters);
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('count')
  async countOpenings(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<number> {
    return this.talentOpeningService.countOpenings(session);
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id')
  async getOpeningById(@Param('id') openingId: string): Promise<OpeningEntity> {
    return this.talentOpeningService.getOpeningById(Number(openingId));
  }
}
