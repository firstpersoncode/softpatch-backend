import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { UserEntity } from 'src/entities/user.entity';
import { Response } from 'express';
import { isNotDev } from 'src/utils/helper';
import { SessionToken } from './session-token.param';
import { SessionGuard } from './session.guard';
import {
  EMAIL_VERIFICATION_COOKIE_NAME,
  USER_COOKIE_NAME,
} from 'src/utils/const';
import { SessionService } from './session.service';
import { SessionGoogleService } from './session-google.service';
import { SessionGithubService } from './session-github.service';
import { TokenEntity } from 'src/entities/token.entity';

@Controller('api/session')
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly sessionGoogleService: SessionGoogleService,
    private readonly sessionGithubService: SessionGithubService,
  ) {}

  @UseGuards(SessionGuard)
  @Get()
  async getAndVerifyUser(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserEntity & { provider: string }> {
    const user = await this.sessionService.getAndVerifyUser(session);

    if ((user as any).token) {
      res.cookie(EMAIL_VERIFICATION_COOKIE_NAME, (user as any).token, {
        maxAge: (user as any).maxAge * 1000,
        httpOnly: true,
        secure: isNotDev(),
        sameSite: isNotDev() ? 'none' : 'lax',
        domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
        path: '/',
      });
      delete (user as any).token;
      delete (user as any).maxAge;
    }

    return { ...user, provider: session.provider };
  }

  @Post('signup')
  async signUp(
    @Body()
    body: {
      email: string;
      password: string;
      role: 'talent' | 'recruiter';
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.sessionService.signUp(body);

    res.cookie(USER_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Signup successfully' };
  }

  @Post('signin')
  async signIn(
    @Body()
    body: {
      email: string;
      password: string;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.sessionService.signIn(body);

    res.cookie(USER_COOKIE_NAME, token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Signin successfully' };
  }

  @UseGuards(SessionGuard)
  @Get('signout')
  async signOut(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.sessionService.signOut(session);
    res.clearCookie(USER_COOKIE_NAME);
    return { message: 'Logged out successfully' };
  }

  @Post('signin/google')
  async googleSignIn(
    @Body()
    body: {
      frontendUrl: string;
      callbackUrl: string;
      entityRole: string;
    },
  ): Promise<MessageDto> {
    const redirectUrl = await this.sessionGoogleService.signIn(body);

    return {
      message: 'Google authentication initiated successfully',
      data: redirectUrl,
    };
  }

  @Get('signin/google/callback')
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ): Promise<void> {
    const redirectUrl = await this.sessionGoogleService.handleCallback(
      code,
      state,
    );

    res.redirect(redirectUrl);
  }

  @Get('signin/google/validate')
  async googleValidateSession(
    @Query('token') token: string,
    // @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const validatedToken =
      await this.sessionGoogleService.validateSession(token);

    const maxAge = 60 * 60 * 24 * 30;

    res.cookie(USER_COOKIE_NAME, validatedToken, {
      maxAge: Number(maxAge) * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Google session validated successfully' };
  }

  @UseGuards(SessionGuard)
  @Post('signin/github')
  async githubSignIn(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    body: {
      frontendUrl: string;
      entityRole: string;
    },
  ): Promise<MessageDto> {
    const redirectUrl = await this.sessionGithubService.signIn(session, body);

    return {
      message: 'Github authentication initiated successfully',
      data: redirectUrl,
    };
  }

  @Get('signin/github/callback')
  async githubCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ): Promise<void> {
    const redirectUrl = await this.sessionGithubService.handleCallback(
      code,
      state,
    );

    res.redirect(redirectUrl);
  }

  @Get('signin/github/validate')
  async githubValidateSession(
    @Query('token') token: string,
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const validatedToken =
      await this.sessionGithubService.validateSession(token);

    res.cookie(USER_COOKIE_NAME, validatedToken, {
      maxAge: Number(maxAge) * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Github session validated successfully' };
  }
}
