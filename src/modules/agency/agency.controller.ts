import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import {
  DeveloperDto,
  JobDto,
  ProfileDto,
  TestDto,
  TrainingDto,
} from './agency.dtos';
import { AgencyEntity } from './agency.entity';
import { AgencyService } from './agency.service';
import { AgencyDeveloperEntity } from './agency-developer.entity';
import { AgencyJobEntity } from './agency-job.entity';
import { AgencyTestEntity } from './agency-test.entity';
import { AgencyTrainingEntity } from './agency-training.entity';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { RolesGuard } from 'src/guards/roles.guard';

@Controller('api/agency')
@Roles(['agency'])
@UseGuards(ProtectedGuard, RolesGuard)
export class AgencyController {
  constructor(private readonly agencyService: AgencyService) {}

  @Get('profile')
  async me(@Req() req: Request): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.getProfile(req);
  }

  @Post('profile')
  async storeProfile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: ProfileDto,
  ): Promise<AgencyEntity & { type: string }> {
    return this.agencyService.storeProfile(req, res, body);
  }

  @Post('developer')
  async storeDeveloper(
    @Req() req: Request,
    @Body() body: DeveloperDto,
  ): Promise<AgencyDeveloperEntity> {
    return this.agencyService.storeDeveloper(req, body);
  }

  @Delete('developer/:id')
  async deleteDeveloper(
    @Req() req: Request,
    @Param() params: any,
  ): Promise<void> {
    return this.agencyService.deleteDeveloper(req, params.id);
  }

  @Post('job')
  async storeJob(
    @Req() req: Request,
    @Body() body: JobDto,
  ): Promise<AgencyJobEntity> {
    return this.agencyService.storeJob(req, body);
  }

  @Delete('job/:id')
  async deleteJob(@Req() req: Request, @Param() params: any): Promise<void> {
    return this.agencyService.deleteJob(req, params.id);
  }

  @Post('test')
  async storeTest(
    @Req() req: Request,
    @Body() body: TestDto,
  ): Promise<AgencyTestEntity> {
    return this.agencyService.storeTest(req, body);
  }

  @Delete('test/:id')
  async deleteTest(@Req() req: Request, @Param() params: any): Promise<void> {
    return this.agencyService.deleteTest(req, params.id);
  }

  @Post('training')
  async storeTraining(
    @Req() req: Request,
    @Body() body: TrainingDto,
  ): Promise<AgencyTrainingEntity> {
    return this.agencyService.storeTraining(req, body);
  }

  @Delete('training/:id')
  async deleteTraining(
    @Req() req: Request,
    @Param() params: any,
  ): Promise<void> {
    return this.agencyService.deleteTraining(req, params.id);
  }
}
