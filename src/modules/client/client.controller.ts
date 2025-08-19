import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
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
import { ClientAuthService } from './client-auth.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { ClientRequestPasswordService } from './client-request-password.service';
import { ProfileDto } from './client.dtos';
import { ClientProfileService } from './client-profile.service';
import { Response } from 'express';
import { ClientGoogleAuthService } from './client-google-auth.service';
import { ClientLinkedInAuthService } from './client-linkedin-auth.service';
import { getCookieName, isNotDev } from 'src/utils/helper';
@Controller('api/client')
export class ClientController {
  constructor(
    private readonly clientAuthService: ClientAuthService,
    private readonly clientRequestPasswordService: ClientRequestPasswordService,
    private readonly clientProfileService: ClientProfileService,
    private readonly clientGoogleAuthService: ClientGoogleAuthService,
    private readonly clientLinkedInAuthService: ClientLinkedInAuthService,
  ) {}

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<ClientEntity>;
    }
  > {
    delete session.user.password;
    if (session.auth?.code) delete session.auth.code;
    return session;
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.clientAuthService.signUp(body);

    res.cookie(getCookieName('client'), token, {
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
    const { token, maxAge } = await this.clientAuthService.signIn(body);

    res.cookie(getCookieName('client'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientAuthService.signOut(session);
    res.clearCookie(getCookieName('client'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.clientGoogleAuthService.initiateGoogleAuth();

    return {
      message: 'Google authentication initiated successfully',
      redirectUrl,
    };
  }

  @Get('auth/google/callback')
  async handleGoogleCallback(
    @Query('code') code: string,
    @Res() res: Response,
  ): Promise<void> {
    const { redirectUrl } =
      await this.clientGoogleAuthService.handleGoogleCallback(code);

    res.redirect(redirectUrl);
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google/session')
  async validateGoogleSession(
    @Query('token') token: string,
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token: validatedToken, maxAge: validatedMaxAge } =
      await this.clientGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('client'), validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Google session validated successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/linkedin')
  async initiateLinkedInAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.clientLinkedInAuthService.initiateLinkedInAuth();

    return {
      message: 'LinkedIn authentication initiated successfully',
      redirectUrl,
    };
  }

  @Get('auth/linkedin/callback')
  async handleLinkedInCallback(
    @Query('code') code: string,
    @Res() res: Response,
  ): Promise<void> {
    const { redirectUrl } =
      await this.clientLinkedInAuthService.handleLinkedInCallback(code);

    res.redirect(redirectUrl);
  }

  @UseGuards(HeaderGuard)
  @Get('auth/linkedin/session')
  async validateLinkedInSession(
    @Query('token') token: string,
    @Query('maxAge') maxAge: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token: validatedToken, maxAge: validatedMaxAge } =
      await this.clientLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('client'), validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'LinkedIn session validated successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.clientRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('client'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['client'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.clientRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('client'), token, {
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

  @Roles(['client'])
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
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('client'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ProfileDto,
  ): Promise<MessageDto> {
    await this.clientProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }
}
