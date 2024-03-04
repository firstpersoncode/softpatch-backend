import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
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

@Controller('api/agency')
export class AgencyController {
  constructor(private readonly agencyService: AgencyService) {}

  @Get('profile')
  @Roles(['agency'])
  async me(@Req() req: Request): Promise<AgencyEntity> {
    return this.agencyService.getProfile(req);
  }

  @Post('profile')
  @Roles(['agency'])
  async storeProfile(
    @Req() req: Request,
    @Body() body: ProfileDto,
  ): Promise<AgencyEntity> {
    return this.agencyService.storeProfile(req, body);
  }

  @Post('developer')
  @Roles(['agency'])
  async storeDeveloper(
    @Req() req: Request,
    @Body() body: DeveloperDto,
  ): Promise<AgencyDeveloperEntity> {
    return this.agencyService.storeDeveloper(req, body);
  }

  @Delete('developer/:id')
  @Roles(['agency'])
  async deleteDeveloper(
    @Req() req: Request,
    @Param() params: any,
  ): Promise<void> {
    return this.agencyService.deleteDeveloper(req, params.id);
  }

  @Post('job')
  @Roles(['agency'])
  async storeJob(
    @Req() req: Request,
    @Body() body: JobDto,
  ): Promise<AgencyJobEntity> {
    return this.agencyService.storeJob(req, body);
  }

  @Delete('job/:id')
  @Roles(['agency'])
  async deleteJob(@Req() req: Request, @Param() params: any): Promise<void> {
    return this.agencyService.deleteJob(req, params.id);
  }

  @Post('test')
  @Roles(['agency'])
  async storeTest(
    @Req() req: Request,
    @Body() body: TestDto,
  ): Promise<AgencyTestEntity> {
    return this.agencyService.storeTest(req, body);
  }

  @Delete('test/:id')
  @Roles(['agency'])
  async deleteTest(@Req() req: Request, @Param() params: any): Promise<void> {
    return this.agencyService.deleteTest(req, params.id);
  }

  @Post('training')
  @Roles(['agency'])
  async storeTraining(
    @Req() req: Request,
    @Body() body: TrainingDto,
  ): Promise<AgencyTrainingEntity> {
    return this.agencyService.storeTraining(req, body);
  }

  @Delete('training/:id')
  @Roles(['agency'])
  async deleteTraining(
    @Req() req: Request,
    @Param() params: any,
  ): Promise<void> {
    return this.agencyService.deleteTraining(req, params.id);
  }
}
