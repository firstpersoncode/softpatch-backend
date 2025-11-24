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
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import { MessageDto } from 'src/dtos/response.dtos';
import { OpeningEntity } from 'src/entities/opening/opening.entity';
import {
  OpeningDto,
  OpeningFiltersDto,
  RecruiterOpeningService,
} from './recruiter-opening.service';
import { OpeningLabelEntity } from 'src/entities/opening/opening_label.entity';

@Controller('api/recruiter/opening')
export class RecruiterOpeningController {
  constructor(
    private readonly recruiterOpeningService: RecruiterOpeningService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getOpenings(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: OpeningFiltersDto,
  ): Promise<OpeningEntity[]> {
    return this.recruiterOpeningService.getOpenings(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('count')
  async countOpenings(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query() filters: OpeningFiltersDto,
  ): Promise<number> {
    return this.recruiterOpeningService.countOpenings(session, filters);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('labels')
  async getOpeningLabels(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<OpeningLabelEntity[]> {
    return this.recruiterOpeningService.getOpeningLabels(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('inactive')
  async getInactiveOpenings(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<OpeningEntity[]> {
    return this.recruiterOpeningService.getInactiveOpenings(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put('update')
  async updateOpening(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    opening: OpeningDto,
  ): Promise<MessageDto> {
    await this.recruiterOpeningService.updateOpening(session, opening);
    return { message: 'Opening updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post()
  async createOpening(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    opening: OpeningDto,
  ): Promise<MessageDto> {
    await this.recruiterOpeningService.createOpening(session, opening);
    return { message: 'Opening created successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post('pipeline')
  async createOpeningPipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    opening: OpeningDto,
  ): Promise<MessageDto> {
    await this.recruiterOpeningService.createOpeningPipeline(opening);
    return { message: 'Opening Pipeline created successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('pipeline/:id/finish')
  async finishOpeningPipeline(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') openingId: string,
  ): Promise<MessageDto> {
    await this.recruiterOpeningService.finishOpeningPipeline(
      session,
      Number(openingId),
    );

    return { message: 'Opening finished successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get(':id')
  async getOpeningById(@Param('id') openingId: string): Promise<OpeningEntity> {
    return this.recruiterOpeningService.getOpeningById(Number(openingId));
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Delete(':id')
  async deleteOpening(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.recruiterOpeningService.deleteOpening(session, Number(id));
    return { message: 'Opening deleted successfully.' };
  }

  // @UserRole('recruiter')
  // @UseGuards(SessionGuard, UserRoleGuard)
  // @Put()
  // async updateOpening(
  //   @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  //   @Body()
  //   opening: OpeningDto,
  // ): Promise<MessageDto> {
  //   await this.recruiterOpeningService.updateOpening(session, opening);
  //   return { message: 'Opening updated successfully.' };
  // }

  // @UserRole('recruiter')
  // @UseGuards(SessionGuard, UserRoleGuard)
  // @Delete(':id')
  // async deleteOpening(
  //   @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  //   @Param('id') id: string,
  // ): Promise<MessageDto> {
  //   await this.recruiterOpeningService.deleteOpening(session, id);
  //   return { message: 'Opening deleted successfully.' };
  // }
}
