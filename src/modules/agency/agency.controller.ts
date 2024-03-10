import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { AgencyService } from './agency.service';
import { AgencyEntity } from 'src/entities/agency.entity';
import { RolesGuard } from 'src/guards/roles.guard';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { UserDto } from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';

import {
  AgencyDto,
  DeveloperDto,
  JobDto,
  TestDto,
  TrainingDto,
} from './agency.dtos';

@Controller('api/agency')
export class AgencyController {
  constructor(private readonly agencyService: AgencyService) {}

  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.signUp(body, res);
  }

  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.signIn(body, res);
  }

  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Req() req: Request,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.getUser(req);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: AgencyDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveProfile(req, res, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('developer')
  async saveDeveloper(
    @Req() req: Request,
    @Body() body: DeveloperDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveDeveloper(req, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('job')
  async saveJob(
    @Req() req: Request,
    @Body() body: JobDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveJob(req, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('test')
  async saveTest(
    @Req() req: Request,
    @Body() body: TestDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveTest(req, body);
  }

  @Roles(['agency'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('training')
  async saveTraining(
    @Req() req: Request,
    @Body() body: TrainingDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.saveTraining(req, body);
  }
}
