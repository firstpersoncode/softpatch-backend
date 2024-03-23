import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { DeveloperDto } from './developer.dtos';
import { DeveloperService } from './developer.service';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { RolesGuard } from 'src/guards/roles.guard';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { UserDto } from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { Session as JWTSession } from 'src/utils/jwt';
import { Session } from 'src/decorators/session.decorator';
import { DeveloperAuthService } from './developer-auth.service';

@Controller('api/developer')
export class DeveloperController {
  constructor(
    private readonly developerService: DeveloperService,
    private readonly developerAuthService: DeveloperAuthService,
  ) {}

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Session() session: JWTSession,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.getUser(session);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session() session: JWTSession,
    @Res({ passthrough: true }) res: Response,
    @Body() body: DeveloperDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.saveProfile(session, res, body);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Delete('close')
  async close(
    @Session() session: JWTSession,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    await this.developerService.close(session);
    return { message: 'Close account successfully' };
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerAuthService.signUp(body, res);
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerAuthService.signIn(body, res);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }
}
