import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AdminEntity } from 'src/entities/admin.entity';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles } from 'src/decorators/roles.decorator';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency.entity';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { InvitedUserDto } from './admin.dtos';
import { Session } from 'src/decorators/session.decorator';
import { Session as JWTSession } from 'src/utils/jwt';
import { OTP } from 'src/decorators/session-otp.decorator';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
import { AdminService } from './admin.service';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly adminAuthService: AdminAuthService,
    private readonly adminRequestPasswordService: AdminRequestPasswordService,
    private readonly adminUsersService: AdminUsersService,
  ) {}

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Session() session: JWTSession,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.getUser(session);
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminAuthService.signUp(body, res);
  }

  @UseGuards(ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminAuthService.signIn(body, res);
  }

  @Roles(['admin'])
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
  ): Promise<AdminEntity & { type: string }> {
    return this.adminRequestPasswordService.requestPassword(body, res);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
    @Session() session: JWTSession,
    @OTP() getOtp: (secret: string) => string,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminRequestPasswordService.requestPasswordVerification(
      session,
      getOtp,
      res,
      body,
    );
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard, ValidatorPasswordGuard)
  @Post('update-password')
  async updatePassword(
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
    @Session() session: JWTSession,
  ): Promise<MessageDto> {
    await this.adminRequestPasswordService.updatePassword(session, res, body);
    return { message: 'Password updated successfully' };
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('users')
  async getUsers(
    @Session() session: JWTSession,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    return this.adminUsersService.getUsers(session);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard, ValidatorUsernameGuard)
  @Post('users')
  async inviteUser(
    @Session() session: JWTSession,
    @Body() body: InvitedUserDto,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    return this.adminUsersService.inviteUser(session, body);
  }
}
