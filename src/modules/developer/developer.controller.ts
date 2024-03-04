import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { ProfileDto } from './developer.dtos';
import { DeveloperService } from './developer.service';
import { DeveloperEntity } from 'src/modules/developer/developer.entity';

@Controller('api/developer')
export class DeveloperController {
  constructor(private readonly developerService: DeveloperService) {}

  @Get('profile')
  @Roles(['developer'])
  async me(@Req() req: Request): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.getProfile(req);
  }

  @Post('profile')
  @Roles(['developer'])
  async storeProfile(
    @Req() req: Request,
    @Body() body: ProfileDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.storeProfile(req, body);
  }
}
