import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { ProfileDto } from './agency.dtos';
import { AgencyEntity } from './agency.entity';
import { AgencyService } from './agency.service';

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
}
