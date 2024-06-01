import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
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

@Controller('api/agency')
export class AgencyController {
  constructor(
    private readonly agencyAuthService: AgencyAuthService,
    private readonly agencyRequestPasswordService: AgencyRequestPasswordService,
  ) {}

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session()
    session: SessionEntity & {
      user: UserEntity & {
        entity: AgencyEntity;
      };
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity & {
        entity: AgencyEntity;
      };
    }
  > {
    delete session.user.password;
    return session;
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signup')
  async signUp(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.agencyAuthService.signUp(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.agencyAuthService.signIn(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @Roles(['agency'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity & {
        entity: AgencyEntity;
      };
    },
  ): Promise<MessageDto> {
    await this.agencyAuthService.signOut(session);
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(@Body() body: UserEmailDto): Promise<MessageDto> {
    const { token, maxAge } =
      await this.agencyRequestPasswordService.requestPassword(body);
    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['agency'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session()
    session: SessionEntity & {
      user: UserEntity & {
        entity: AgencyEntity;
      };
    },
    @Body() body: OTPDto,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.agencyRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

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
      user: UserEntity & {
        entity: AgencyEntity;
      };
    },
    @Body() body: UserPasswordDto,
  ): Promise<MessageDto> {
    await this.agencyRequestPasswordService.updatePassword(session, body);
    return { message: 'Password updated successfully' };
  }
}
