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
import { SessionLinkedInService } from './session-linkedin.service';
import { TokenEntity } from 'src/entities/token.entity';

@Controller('api/session')
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly sessionGoogleService: SessionGoogleService,
    private readonly sessionLinkedInService: SessionLinkedInService,
  ) {}

  @UseGuards(SessionGuard)
  @Get()
  async getAndVerifyUser(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserEntity> {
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

    return user;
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
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const validatedToken =
      await this.sessionGoogleService.validateSession(token);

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

  @Post('signin/linkedin')
  async linkedInInitialAuth(
    @Body() body: { frontendUrl: string; role: 'talent' | 'recruiter' },
  ): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.sessionLinkedInService.initiateAuth(body);

    return {
      message: 'LinkedIn authentication initiated successfully',
      redirectUrl,
    };
  }

  @Get('signin/linkedin/callback')
  async linkedInCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ): Promise<void> {
    const { redirectUrl } = await this.sessionLinkedInService.handleCallback(
      code,
      state,
    );

    res.redirect(redirectUrl);
  }

  @Get('signin/linkedin/validate')
  async linkedInValidateSession(
    @Query('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const validatedToken =
      await this.sessionLinkedInService.validateSession(token);

    res.cookie(USER_COOKIE_NAME, validatedToken, {
      maxAge: this.sessionLinkedInService.maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'LinkedIn session validated successfully' };
  }
}
