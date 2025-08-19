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
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AgencyAuthService } from './agency-auth.service';
import { AgencyRequestPasswordService } from './agency-request-password.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AgencyDto } from './agency.dtos';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyService } from './agency.service';
import { Response } from 'express';
import { AgencyGoogleAuthService } from './agency-google-auth.service';
import { AgencyLinkedInAuthService } from './agency-linkedin-auth.service';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
@Controller('api/agency')
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly agencyAuthService: AgencyAuthService,
    private readonly agencyRequestPasswordService: AgencyRequestPasswordService,
    private readonly agencyProfileService: AgencyProfileService,
    private readonly agencyGoogleAuthService: AgencyGoogleAuthService,
    private readonly agencyLinkedInAuthService: AgencyLinkedInAuthService,
  ) {}

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AgencyRolesGuard)
  @Get('agencies')
  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyService.getAgencies();
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AgencyEntity>;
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
    const { token, maxAge } = await this.agencyAuthService.signUp(body);
    res.cookie(getCookieName('agency'), token, {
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
    const { token, maxAge } = await this.agencyAuthService.signIn(body);
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyAuthService.signOut(session);
    res.clearCookie(getCookieName('agency'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.agencyGoogleAuthService.initiateGoogleAuth();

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
      await this.agencyGoogleAuthService.handleGoogleCallback(code);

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
      await this.agencyGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('agency'), validatedToken, {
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
      await this.agencyLinkedInAuthService.initiateLinkedInAuth();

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
      await this.agencyLinkedInAuthService.handleLinkedInCallback(code);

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
      await this.agencyLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('agency'), validatedToken, {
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
      await this.agencyRequestPasswordService.requestPassword(body);
    res.cookie(getCookieName('agency'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });
    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['agency'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.agencyRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );
    res.cookie(getCookieName('agency'), token, {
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

  @Roles(['agency'])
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
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('agency'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: AgencyDto,
  ): Promise<MessageDto> {
    await this.agencyProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }
}
