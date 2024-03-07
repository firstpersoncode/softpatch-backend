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
import { ProfileDto } from './developer.dtos';
import { DeveloperService } from './developer.service';
import { DeveloperEntity } from 'src/modules/developer/developer.entity';
import { RolesGuard } from 'src/guards/roles.guard';
import { ProtectedGuard } from 'src/guards/protected.guard';

@Controller('api/developer')
@Roles(['developer'])
@UseGuards(ProtectedGuard, RolesGuard)
export class DeveloperController {
  constructor(private readonly developerService: DeveloperService) {}

  @Get('profile')
  async me(@Req() req: Request): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.getProfile(req);
  }

  @Post('profile')
  async storeProfile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: ProfileDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.storeProfile(req, res, body);
  }
}
