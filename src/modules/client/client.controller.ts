import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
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

@Controller('api/client')
export class ClientController {
  constructor(
    private readonly clientAuthService: ClientAuthService,
    private readonly clientRequestPasswordService: ClientRequestPasswordService,
    private readonly clientProfileService: ClientProfileService,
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
  async signUp(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.clientAuthService.signUp(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.clientAuthService.signIn(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @Roles(['client'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<MessageDto> {
    await this.clientAuthService.signOut(session);
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(@Body() body: UserEmailDto): Promise<MessageDto> {
    const { token, maxAge } =
      await this.clientRequestPasswordService.requestPassword(body);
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
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.clientRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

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
  ): Promise<MessageDto> {
    await this.clientRequestPasswordService.updatePassword(session, body);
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
}
