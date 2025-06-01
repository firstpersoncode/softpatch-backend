import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  // Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { DeveloperDto, TaskDto, TestsFiltersDto } from './developer.dtos';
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
// import { ZohoConsumerGuard } from 'src/guards/zoho-consumer.guard';
import { DeveloperTestService } from './developer-test.service';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { Response } from 'express';
import { removeUrlProtocol } from 'src/utils/helper';
// import {
//   ContactRef,
//   DeveloperZohoContactDto,
//   QueryContactsDto,
//   // ZohoMiddlewareService,
// } from 'src/services/zoho-middleware.service';

@Controller('api/developer')
export class DeveloperController {
  constructor(
    private readonly developerAuthService: DeveloperAuthService,
    private readonly developerGoogleAuthService: DeveloperGoogleAuthService,
    private readonly developerLinkedInAuthService: DeveloperLinkedInAuthService,
    private readonly developerRequestPasswordService: DeveloperRequestPasswordService,
    private readonly developerProfileService: DeveloperProfileService,
    private readonly developerTestService: DeveloperTestService,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    }
  > {
    delete session.user.password;
    return session;
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.developerAuthService.signUp(body);

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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
    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerAuthService.signOut(session);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
    });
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['developer'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session()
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

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.developerRequestPasswordService.updatePassword(session, body);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_DEVELOPER_URI),
    });
    return { message: 'Password updated successfully' };
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session()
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
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<{ total: number; missing: { field: string; value: number }[] }> {
    return this.developerProfileService.getCompletion(session);
  }

  @Roles(['developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Delete('close')
  async close(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<MessageDto> {
    await this.developerProfileService.close(session);
    return { message: 'Close account successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests')
  async getTests(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<SkillTestEntity[]> {
    return this.developerTestService.getTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/count')
  async countTests(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<number> {
    return this.developerTestService.countTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/suggestions')
  async getSuggestedSkills(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    return this.developerTestService.getSuggestedSkills(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/suggestion-skills')
  async getSuggestedSkillTests(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<SkillTestEntity[]> {
    return this.developerTestService.getSuggestedSkillTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id')
  async getTest(@Param('id') id: string): Promise<SkillTestEntity> {
    return this.developerTestService.getTest(Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/:id')
  async submitTest(
    @Session()
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Body() body: TaskDto[],
  ): Promise<MessageDto> {
    await this.developerTestService.submitTest(session, Number(id), body);
    return { message: 'Test submitted successfully' };
  }

  // @UseGuards(ZohoConsumerGuard)
  // @Get('zoho/contacts')
  // async getContacts(@Query() query: QueryContactsDto) {
  //   return this.zohoMiddlewareService.getContacts(query);
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Post('zoho/contacts')
  // async syncContacts(
  //   @Body() body: DeveloperZohoContactDto[],
  // ): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.syncContacts(body);
  //   return { message: 'Zoho contacts sync successfully' };
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Delete('zoho/contacts')
  // async deleteContacts(@Query('refs') refs: string): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.deleteContacts(refs);
  //   return { message: 'Zoho contact references delete successfully' };
  // }

  // @UseGuards(ZohoConsumerGuard)
  // @Put('zoho/contacts')
  // async updateContactRefs(@Body() body: ContactRef[]): Promise<MessageDto> {
  //   await this.zohoMiddlewareService.updateContactRefs(body);
  //   return { message: 'Zoho contact refs updated successfully' };
  // }
}
