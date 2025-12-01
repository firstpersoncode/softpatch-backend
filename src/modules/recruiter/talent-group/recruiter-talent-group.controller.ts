import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { TokenEntity } from 'src/entities/token.entity';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import {
  RecruiterTalentGroupService,
  TalentFiltersDto,
  TalentGroupDto,
  TalentGroupFiltersDto,
} from './recruiter-talent-group.service';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { RecruiterTalentGroupEntity } from 'src/entities/recruiter/recruiter_talent_group.entity';
import { RecruiterTalentGroupLabelEntity } from 'src/entities/recruiter/recruiter_talent_group_label.entity';
@Controller('api/recruiter/talent-group')
export class RecruiterTalentGroupController {
  constructor(
    private readonly recruiterTalentGroupService: RecruiterTalentGroupService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getTalentGroups(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: TalentGroupFiltersDto,
  ): Promise<RecruiterTalentGroupEntity[]> {
    return this.recruiterTalentGroupService.getTalentGroups(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('count')
  async countTalentGroups(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: TalentGroupFiltersDto,
  ): Promise<number> {
    return this.recruiterTalentGroupService.countTalentGroups(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('labels')
  async getTalentGroupLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<RecruiterTalentGroupLabelEntity[]> {
    return this.recruiterTalentGroupService.getTalentGroupLabels(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post()
  async createTalentGroup(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    talentGroup: TalentGroupDto,
  ): Promise<MessageDto> {
    await this.recruiterTalentGroupService.createTalentGroup(
      session,
      talentGroup,
    );
    return { message: 'Talent Group created successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put()
  async updateTalentGroup(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    talentGroup: TalentGroupDto,
  ): Promise<MessageDto> {
    await this.recruiterTalentGroupService.updateTalentGroup(
      session,
      talentGroup,
    );
    return { message: 'Talent Group updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Delete(':id')
  async deleteTalentGroup(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id')
    talentGroupId: string,
  ): Promise<MessageDto> {
    await this.recruiterTalentGroupService.deleteTalentGroup(
      session,
      Number(talentGroupId),
    );
    return { message: 'Talent Group deleted successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('search-talents')
  async searchTalents(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: TalentFiltersDto,
  ): Promise<TalentEntity[]> {
    return this.recruiterTalentGroupService.searchTalents(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('search-talents/count')
  async countSearchTalents(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: TalentFiltersDto,
  ): Promise<number> {
    return this.recruiterTalentGroupService.countSearchTalents(
      session,
      filters,
    );
  }
}
