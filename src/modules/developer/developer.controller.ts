import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { DeveloperDto } from './developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { Session } from 'src/params/session.param';
import { DeveloperAuthService } from './developer-auth.service';
import { DeveloperGoogleAuthService } from './developer-google-auth.service';
import { DeveloperLinkedInAuthService } from './developer-linkedin-auth.service';
import { DeveloperRequestPasswordService } from './developer-request-password.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { DeveloperProfileService } from './developer-profile.service';
import { HeaderGuard } from 'src/guards/header.guard';
import { Response } from 'express';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { DeveloperSettingEntity } from 'src/entities/developer/developer_setting.entity';

@Controller('api/developer')
export class DeveloperController {
  constructor(
    private readonly developerAuthService: DeveloperAuthService,
    private readonly developerGoogleAuthService: DeveloperGoogleAuthService,
    private readonly developerLinkedInAuthService: DeveloperLinkedInAuthService,
    private readonly developerRequestPasswordService: DeveloperRequestPasswordService,
    private readonly developerProfileService: DeveloperProfileService,
  ) {}

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<DeveloperEntity>;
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
    const { token, maxAge } = await this.developerAuthService.signUp(body);

    res.cookie(getCookieName('developer'), token, {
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
    const { token, maxAge } = await this.developerAuthService.signIn(body);
    res.cookie(getCookieName('developer'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerAuthService.signOut(session);
    res.clearCookie(getCookieName('developer'));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard)
  @Get('auth/google')
  async initiateGoogleAuth(): Promise<MessageDto & { redirectUrl: string }> {
    const { redirectUrl } =
      await this.developerGoogleAuthService.initiateGoogleAuth();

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
      await this.developerGoogleAuthService.handleGoogleCallback(code);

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
      await this.developerGoogleAuthService.validateGoogleSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('developer'), validatedToken, {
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
      await this.developerLinkedInAuthService.initiateLinkedInAuth();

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
      await this.developerLinkedInAuthService.handleLinkedInCallback(code);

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
      await this.developerLinkedInAuthService.validateLinkedInSession(
        token,
        Number(maxAge),
      );

    res.cookie(getCookieName('developer'), validatedToken, {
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
      await this.developerRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('developer'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['developer'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.developerRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('developer'), token, {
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

  @Roles(['developer'])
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
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerRequestPasswordService.updatePassword(session, body);
    res.clearCookie(getCookieName('developer'));
    return { message: 'Password updated successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: DeveloperDto,
  ): Promise<MessageDto> {
    await this.developerProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('profile/completion')
  async getCompletion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<{ total: number; missing: { field: string; value: number }[] }> {
    return this.developerProfileService.getCompletion(session);
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('settings')
  async getSetting(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSettingEntity> {
    return this.developerProfileService.getSetting(session);
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('settings')
  async saveSetting(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body()
    body: {
      status: string;
      locations: string[];
      work_setups: string[];
      job_arrangements: string[];
      timezones: string[];
    },
  ): Promise<MessageDto> {
    await this.developerProfileService.saveSetting(session, body);
    return { message: 'Setting saved successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Delete('close')
  async close(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<MessageDto> {
    await this.developerProfileService.close(session);
    return { message: 'Close account successfully' };
  }

  @UseGuards(HeaderGuard)
  @Post('accept-invitation')
  async acceptInvitation(
    @Query('token') _token: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto & { data: any }> {
    const { token, maxAge, isNew } =
      await this.developerAuthService.acceptInvitation(_token);
    res.cookie(getCookieName('developer'), token, {
      maxAge: maxAge * 1000,
      httpOnly: false,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'lax',
      domain: isNotDev() ? `.${process.env.DOMAIN}` : undefined,
      path: '/',
    });
    return {
      message: 'Accept invitation successfully',
      token,
      maxAge,
      data: isNew ? 'NEW_USER' : 'EXISTING_USER',
    };
  }
}
