import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { OpeningEntity } from 'src/entities/opening/opening.entity';
import {
  ApplicationDto,
  OpeningFiltersDto,
  OpeningService,
} from './opening.service';
import { MessageDto } from 'src/dtos/response.dtos';
import { Response } from 'express';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { isNotDev } from 'src/utils/helper';
import { UserRole, UserRoleGuard } from '../user/user-role.guard';
import { SessionGuard } from '../session/session.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TokenEntity } from 'src/entities/token.entity';
import { SessionToken } from '../session/session-token.param';

@Controller('api/opening')
export class OpeningController {
  constructor(private readonly openingService: OpeningService) {}

  @Get()
  async getOpenings(
    @Query() filters: OpeningFiltersDto,
  ): Promise<OpeningEntity[]> {
    return this.openingService.getOpenings(filters);
  }

  @Get('count')
  async countOpenings(@Query() filters: OpeningFiltersDto): Promise<number> {
    return this.openingService.countOpenings(filters);
  }

  @Get(':slug')
  async getOpeningBySlug(@Param('slug') slug: string): Promise<OpeningEntity> {
    return this.openingService.getOpeningBySlug(slug);
  }

  @Post('apply')
  async applyToOpening(
    @Body() application: ApplicationDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge, candidate } =
      await this.openingService.applyToOpening(application);

    res.cookie(USER_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return {
      message: 'Application submitted successfully',
      data: candidate,
    };
  }

  @UserRole('talent')
  @UseGuards(SessionGuard, UserRoleGuard)
  @UseInterceptors(FilesInterceptor('files', 1))
  @Post('apply/resume/:candidateId')
  async uploadApplicationResumeFile(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @UploadedFiles() files: Array<any>,
    @Param('candidateId') candidateId: string,
  ): Promise<MessageDto> {
    await this.openingService.uploadApplicationResumeFile(
      session,
      files[0],
      Number(candidateId),
    );
    return { message: 'Application resume file uploaded successfully' };
  }
}
