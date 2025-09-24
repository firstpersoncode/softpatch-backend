import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AdminRegisterGuard } from 'src/guards/admin-register.guard';
import { Response } from 'express';
import { getCookieName, isNotDev } from 'src/utils/helper';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly adminRequestPasswordService: AdminRequestPasswordService,
  ) {}

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AdminEntity>;
    }
  > {
    delete session.user.password;
    if (session.auth?.code) delete session.auth.code;
    return session;
  }

  @UseGuards(
    HeaderGuard,
    AdminRegisterGuard,
    ValidatorUsernameGuard,
    ValidatorPasswordGuard,
  )
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signUp(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signIn(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.adminAuthService.signOut(session);

    res.clearCookie(getCookieName('admin'));

    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['admin'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return {
      message: 'Request password verification successfully',
      token,
      maxAge,
    };
  }

  @Roles(['admin'])
  @AuthStates(['request-password-verified'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorPasswordGuard,
  )
  @Post('update-password')
  async updatePassword(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.adminRequestPasswordService.updatePassword(session, body);

    res.clearCookie(getCookieName('admin'));

    return { message: 'Password updated successfully' };
  }
}
