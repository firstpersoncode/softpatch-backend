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
  InvitedUserDto,
  RecruiterTalentGroupService,
  TalentFiltersDto,
  TalentGroupDto,
  TalentGroupFiltersDto,
} from './recruiter-talent-group.service';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { AgencyTalentGroupEntity } from 'src/entities/agency/agency_talent_group.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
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
  ): Promise<AgencyTalentGroupEntity[]> {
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

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('invite-talent')
  async inviteTalent(
    @Body()
    body: InvitedUserDto,
  ): Promise<MessageDto> {
    const { talent } =
      await this.recruiterTalentGroupService.inviteTalent(body);
    return { message: 'Talent invited successfully.', data: talent };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post('invite-talent/:id/resume')
  async inviteTalentUploadResume(
    @UploadedFiles() files: Array<any>,
    @Param('id') talentId: string,
  ): Promise<MessageDto> {
    await this.recruiterTalentGroupService.inviteTalentUploadResume(
      Number(talentId),
      files[0],
    );
    return { message: 'Talent resume uploaded successfully' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('invite-talent-check-email')
  async inviteTalentCheckEmail(
    @Body()
    body: {
      email: string;
    },
  ): Promise<MessageDto> {
    await this.recruiterTalentGroupService.inviteTalentCheckEmail(body.email);
    return { message: 'Talent invitation email check completed.' };
  }
}
