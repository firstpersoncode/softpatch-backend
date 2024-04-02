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
import {
  OTPDto,
  SessionDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { Session } from 'src/decorators/session.decorator';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { OTP } from 'src/decorators/session-otp.decorator';

@Controller('api/developer')
export class DeveloperController {
  constructor(
    private readonly developerService: DeveloperService,
    private readonly developerAuthService: DeveloperAuthService,
    private readonly developerRequestPasswordService: DeveloperRequestPasswordService,
  ) {}

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Session() session: SessionDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.getUser(session);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session() session: SessionDto,
    @Res({ passthrough: true }) res: Response,
    @Body() body: DeveloperDto,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerService.saveProfile(session, res, body);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Delete('close')
  async close(
    @Session() session: SessionDto,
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

  @UseGuards(ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerRequestPasswordService.requestPassword(body, res);
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
    @Session() session: SessionDto,
    @OTP() getOtp: (secret: string) => string,
  ): Promise<DeveloperEntity & { type: string }> {
    return this.developerRequestPasswordService.requestPasswordVerification(
      session,
      getOtp,
      res,
      body,
    );
  }

  @Roles(['developer'])
  @UseGuards(ProtectedGuard, RolesGuard, ValidatorPasswordGuard)
  @Post('update-password')
  async updatePassword(
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
    @Session() session: SessionDto,
  ): Promise<MessageDto> {
    await this.developerRequestPasswordService.updatePassword(
      session,
      res,
      body,
    );
    return { message: 'Password updated successfully' };
  }
}
