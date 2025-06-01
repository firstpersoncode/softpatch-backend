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
import { ClientJobDto, JobsFiltersDto, ProfileDto } from './client.dtos';
import { ClientProfileService } from './client-profile.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { ClientJobService } from './client-job.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ClientGoogleAuthService } from './client-google-auth.service';
import { ClientLinkedInAuthService } from './client-linkedin-auth.service';
import { removeUrlProtocol } from 'src/utils/helper';

@Controller('api/client')
export class ClientController {
  constructor(
    private readonly clientAuthService: ClientAuthService,
    private readonly clientRequestPasswordService: ClientRequestPasswordService,
    private readonly clientProfileService: ClientProfileService,
    private readonly clientJobService: ClientJobService,
    private readonly clientGoogleAuthService: ClientGoogleAuthService,
    private readonly clientLinkedInAuthService: ClientLinkedInAuthService,
  ) {}

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    const { token, maxAge } = await this.clientAuthService.signUp(body);

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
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
    const { token, maxAge } = await this.clientAuthService.signIn(body);

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });

    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientAuthService.signOut(session);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
    });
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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

    res.cookie('token', validatedToken, {
      maxAge: validatedMaxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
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
      await this.clientRequestPasswordService.requestPassword(body);

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['client'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session()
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

    res.cookie('token', token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
      secure: ['prod', 'production'].includes(process.env.BUILD_ENV),
      sameSite: 'strict',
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
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.clientRequestPasswordService.updatePassword(session, body);
    res.clearCookie('token', {
      domain: removeUrlProtocol(process.env.APP_FRONTEND_CLIENT_URI),
    });
    return { message: 'Password updated successfully' };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Post('profile')
  async saveProfile(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ProfileDto,
  ): Promise<MessageDto> {
    await this.clientProfileService.saveProfile(session, body);
    return { message: 'Profile saved successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs')
  async getJobs(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<ClientJobEntity[]> {
    return this.clientJobService.getJobs(session, filters);
  }

  // delete bulk jobs endpoint
  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('jobs')
  async deleteJobs(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.clientJobService.deleteJobs(session, ids.split(',').map(Number));
    return { message: 'Jobs deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/count')
  async countJobs(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<number> {
    return this.clientJobService.countJobs(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('jobs/create')
  async createJob(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    const test = await this.clientJobService.createJob(session, body);
    return { message: 'Job saved successfully', data: test.id };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('jobs/files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadJobFile(
    @Query('jobId') jobId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.clientJobService.uploadJobFile(jobId, files);
    return { message: 'Job Files saved successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('jobs/:id')
  async getJob(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<ClientJobEntity> {
    return this.clientJobService.getJob(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('jobs/:id')
  async updateJob(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    await this.clientJobService.updateJob(session, Number(id), body);
    return { message: 'Job updated successfully' };
  }
}
