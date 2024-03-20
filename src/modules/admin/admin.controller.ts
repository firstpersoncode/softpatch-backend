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
import { AdminService } from './admin.service';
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

@Controller('api/admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.signUp(body, res);
  }

  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.signIn(body, res);
  }

  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }

  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.requestPassword(body, res);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Body() body: OTPDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.requestPasswordVerification(req, res, body);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('update-password')
  async updatePassword(
    @Body() body: UserPasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.adminService.updatePassword(req, res, body);
    return { message: 'Password updated successfully' };
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('profile')
  async getProfile(
    @Req() req: Request,
  ): Promise<AdminEntity & { type: string }> {
    return this.adminService.getUser(req);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Get('users')
  async getUsers(
    @Req() req: Request,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    return this.adminService.getUsers(req);
  }

  @Roles(['admin'])
  @UseGuards(ProtectedGuard, RolesGuard)
  @Post('users')
  async inviteUser(@Body() body: InvitedUserDto): Promise<MessageDto> {
    await this.adminService.inviteUser(body);
    return { message: 'User invited successfully' };
  }
}
