import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { Response } from 'express';
import { isNotDev } from 'src/utils/helper';
import {
  EMAIL_VERIFICATION_COOKIE_NAME,
  REQUEST_CHANGE_PASSWORD_COOKIE_NAME,
  REQUEST_CHANGE_PASSWORD_VERIFIED_COOKIE_NAME,
  USER_COOKIE_NAME,
} from 'src/utils/const';
import { UserService } from './user.service';
import { SessionToken } from 'src/modules/session/session-token.param';
import { TokenEntity } from 'src/entities/token.entity';
import { SessionGuardKey } from 'src/modules/session/session.guard';
import { SessionGuard } from 'src/modules/session/session.guard';

@Controller('api/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @SessionGuardKey({
    key: REQUEST_CHANGE_PASSWORD_VERIFIED_COOKIE_NAME,
  })
  @UseGuards(SessionGuard)
  @Post('password/change')
  async changePassword(
    @SessionToken(REQUEST_CHANGE_PASSWORD_VERIFIED_COOKIE_NAME)
    session: TokenEntity,
    @Body()
    body: {
      password: string;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.userService.changePassword(session, body.password);

    res.clearCookie(REQUEST_CHANGE_PASSWORD_VERIFIED_COOKIE_NAME);

    return {
      message: 'Password changed successfully',
    };
  }

  @Post('password/change/request')
  async requestChangePassword(
    @Body() body: { email: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.userService.requestChangePassword(
      body.email,
    );

    res.cookie(REQUEST_CHANGE_PASSWORD_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Change password request successful' };
  }

  @SessionGuardKey({
    key: REQUEST_CHANGE_PASSWORD_COOKIE_NAME,
    onError: 'Code Expired',
  })
  @UseGuards(SessionGuard)
  @Post('password/change/verification')
  async requestChangePasswordVerification(
    @SessionToken(REQUEST_CHANGE_PASSWORD_COOKIE_NAME)
    session: TokenEntity,
    @Body()
    body: {
      otp: string;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.userService.requestChangePasswordVerification(
        session,
        body.otp,
      );

    res.clearCookie(REQUEST_CHANGE_PASSWORD_COOKIE_NAME);
    res.cookie(REQUEST_CHANGE_PASSWORD_VERIFIED_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return {
      message: 'Request password verification successfully',
    };
  }

  @SessionGuardKey({
    key: EMAIL_VERIFICATION_COOKIE_NAME,
    onError: 'Code Expired',
  })
  @UseGuards(SessionGuard)
  @Post('email/verification')
  async emailVerification(
    @SessionToken(USER_COOKIE_NAME) userSession: TokenEntity,
    @SessionToken(EMAIL_VERIFICATION_COOKIE_NAME)
    session: TokenEntity,
    @Body()
    body: {
      otp: string;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.userService.emailVerification(userSession, session, body.otp);

    res.clearCookie(EMAIL_VERIFICATION_COOKIE_NAME);

    return {
      message: 'Email verification successfully',
    };
  }

  @Post('email/verification/request')
  async requestEmailVerification(
    @Body() body: { email: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.userService.requestEmailVerification(
      body.email,
    );

    res.cookie(EMAIL_VERIFICATION_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Email verification request successful' };
  }
}
