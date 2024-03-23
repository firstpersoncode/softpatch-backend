import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { AgencyService } from './agency.service';
import { AgencyEntity } from 'src/entities/agency.entity';
import { RolesGuard } from 'src/guards/roles.guard';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { UserDto } from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Session as JWTSession } from 'src/utils/jwt';
import {
  AgencyDto,
  DeveloperDto,
  JobDto,
  TestDto,
  TrainingDto,
} from './agency.dtos';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { Session } from 'src/decorators/session.decorator';
import { AgencyAuthService } from './agency-auth.service';
import { AgencyDetailsService } from './agency-details.service';

@Controller('api/agency')
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly agencyAuthService: AgencyAuthService,
    private readonly agencyDetailsService: AgencyDetailsService,
  ) {}

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Session() session: JWTSession,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.getUser(session);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session() session: JWTSession,
    @Res({ passthrough: true }) res: Response,
    @Body() body: AgencyDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveProfile(session, res, body);
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyAuthService.signUp(body, res);
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyAuthService.signIn(body, res);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('developer')
  async saveDeveloper(
    @Session() session: JWTSession,
    @Body() body: DeveloperDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyDetailsService.saveDeveloper(session, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('job')
  async saveJob(
    @Session() session: JWTSession,
    @Body() body: JobDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyDetailsService.saveJob(session, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('test')
  async saveTest(
    @Session() session: JWTSession,
    @Body() body: TestDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyDetailsService.saveTest(session, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('training')
  async saveTraining(
    @Session() session: JWTSession,
    @Body() body: TrainingDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyDetailsService.saveTraining(session, body);
  }
}
