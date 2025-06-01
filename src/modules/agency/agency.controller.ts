import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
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
import {
  AgencyDto,
  DeveloperDto,
  DevelopersFiltersDto,
  InvitedDeveloperDto,
  SkillTestDto,
  TestsFiltersDto,
} from './agency.dtos';
import { AgencyProfileService } from './agency-profile.service';
import { AgencyService } from './agency.service';
import { AgencyDevelopersService } from './agency-developers.service';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { AgencyDeveloperProfileService } from './agency-developer-profile.service';
import { AgencyTestService } from './agency-test.service';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { CategoryEntity } from 'src/entities/category.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AgencyGoogleAuthService } from './agency-google-auth.service';
import { AgencyLinkedInAuthService } from './agency-linkedin-auth.service';
import { removeUrlProtocol } from 'src/utils/helper';
// import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api/agency')
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly agencyAuthService: AgencyAuthService,
    private readonly agencyRequestPasswordService: AgencyRequestPasswordService,
    private readonly agencyProfileService: AgencyProfileService,
    private readonly agencyDevelopersService: AgencyDevelopersService,
    private readonly agencyDeveloperProfileService: AgencyDeveloperProfileService,
    private readonly agencyTestService: AgencyTestService,
    private readonly agencyGoogleAuthService: AgencyGoogleAuthService,
    private readonly agencyLinkedInAuthService: AgencyLinkedInAuthService,
  ) {}

  @Roles(['agency', 'developer'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('agencies')
  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyService.getAgencies();
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AgencyEntity>;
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
    const { token, maxAge } = await this.agencyAuthService.signUp(body);
    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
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
    const { token, maxAge } = await this.agencyAuthService.signIn(body);
    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });
    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyAuthService.signOut(session);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
    });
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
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
      await this.agencyRequestPasswordService.requestPassword(body);
    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });
    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['agency'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session()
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
    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.agencyRequestPasswordService.updatePassword(session, body);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_AGENCY_URI),
    });
    return { message: 'Password updated successfully' };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: AgencyDto,
  ): Promise<MessageDto> {
    await this.agencyProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('developers')
  async getDevelopers(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<DeveloperEntity[]> {
    return this.agencyDevelopersService.getDevelopers(session, filters);
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorUsernameGuard,
  )
  @Post('developers')
  async inviteDeveloper(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: InvitedDeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.inviteDeveloper(session, body);
    return { message: 'Developer invited successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('developers')
  async reinviteDevelopers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.agencyDevelopersService.reinviteDevelopers(
      ids.split(',').map(Number),
    );
    return { message: 'Developers reinvited successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('developers')
  async deleteDevelopers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.agencyDevelopersService.deleteDevelopers(
      ids.split(',').map(Number),
    );
    return { message: 'Developers deleted successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('developers/count')
  async countDevelopers(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<number> {
    return this.agencyDevelopersService.countDevelopers(session, filters);
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('developers/:id')
  async getDeveloper(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<DeveloperEntity> {
    return this.agencyDevelopersService.getDeveloper(session, Number(id));
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('developers/:id')
  async saveDeveloperProfile(
    @Param('id') id: string,
    @Body() body: DeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDeveloperProfileService.saveProfile(Number(id), body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests')
  async getTests(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<AgencyTestEntity[]> {
    return this.agencyTestService.getTests(session, filters);
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/count')
  async countTests(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<number> {
    return this.agencyTestService.countTests(session, filters);
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('tests/categories')
  async getCategories(): Promise<CategoryEntity[]> {
    return this.agencyService.getCategories();
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/create')
  async createTest(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: SkillTestDto,
  ): Promise<MessageDto> {
    const test = await this.agencyTestService.createTest(session, body);
    return { message: 'Test saved successfully', data: test.id };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadTestFile(
    @Query('testId') testId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.agencyTestService.uploadTestFile(testId, files);
    return { message: 'Test saved successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/assign')
  async assignTest(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('testId') testId: string,
    @Query('developerIds') developerIds: string,
  ): Promise<MessageDto> {
    await this.agencyTestService.assignTest(session, testId, developerIds);
    return { message: 'Test assigned successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('tests/unassign')
  async unassignTest(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('testId') testId: string,
    @Query('developerId') developerId: string,
  ): Promise<MessageDto> {
    await this.agencyTestService.unassignTest(session, testId, developerId);
    return { message: 'Test unassigned successfully' };
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/:id')
  async getTest(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<AgencyTestEntity> {
    return this.agencyTestService.getTest(session, Number(id));
  }
}
