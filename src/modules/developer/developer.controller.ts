import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { DeveloperDto } from './developer.dtos';
import { DeveloperService } from './developer.service';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { RolesGuard } from 'src/guards/roles.guard';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { UserDto } from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';

@Controller('api/developer')
export class DeveloperController {
  constructor(private readonly developerService: DeveloperService) {}

  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.signUp(body, res);
  }

  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.signIn(body, res);
  }

  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Delete('close')
  async close(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerService.close(req, res);
    return { message: 'Close account successfully' };
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Req() req: Request,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.getUser(req);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: DeveloperDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.saveProfile(req, res, body);
  }
}
