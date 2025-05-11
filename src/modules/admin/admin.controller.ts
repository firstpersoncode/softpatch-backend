import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { InvitedUserDto, UsersFiltersDto } from './admin.dtos';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AdminRegisterGuard } from 'src/guards/admin-register.guard';
import { AdminRoles, AdminRolesGuard } from 'src/guards/admin_roles.guard';
import { ClientEntity } from 'src/entities/client/client.entity';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly adminRequestPasswordService: AdminRequestPasswordService,
    private readonly adminUsersService: AdminUsersService,
  ) {}

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AdminEntity>;
    }
  > {
    delete session.user.password;
    return session;
  }

  @UseGuards(
    HeaderGuard,
    AdminRegisterGuard,
    ValidatorUsernameGuard,
    ValidatorPasswordGuard,
  )
  @Post('signup')
  async signUp(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signUp(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(@Body() body: UserDto): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signIn(body);
    return { message: 'Signup successfully', token, maxAge };
  }

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
  ): Promise<MessageDto> {
    await this.adminAuthService.signOut(session);
    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(@Body() body: UserEmailDto): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPassword(body);
    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['admin'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Body() body: OTPDto,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    return {
      message: 'Request password verification successfully',
      token,
      maxAge,
    };
  }

  @Roles(['admin'])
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
      user: UserEntity<AdminEntity>;
    },
    @Body() body: UserPasswordDto,
  ): Promise<MessageDto> {
    await this.adminRequestPasswordService.updatePassword(session, body);
    return { message: 'Password updated successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('users')
  async getUsers(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Query() filters: UsersFiltersDto,
  ): Promise<
    UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>[]
  > {
    return this.adminUsersService.getUsers(session, filters);
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
    ValidatorUsernameGuard,
  )
  @Post('users')
  async inviteUser(@Body() body: InvitedUserDto): Promise<MessageDto> {
    await this.adminUsersService.inviteUser(body);
    return { message: 'User invited successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('users')
  async resendInvite(@Query('ids') ids: string): Promise<MessageDto> {
    console.log('ids', ids);
    await this.adminUsersService.resendInvite(ids.split(',').map(Number));
    return { message: 'Users reinvited successfully' };
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
  )
  @Delete('users')
  async deleteUsers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.deleteUsers(ids.split(',').map(Number));
    return { message: 'User deleted successfully' };
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
  )
  @Delete('users/access')
  async revokeUsers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.revokeUsers(ids.split(',').map(Number));
    return { message: 'Users revoked successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('users/count')
  async countUsers(
    @Session()
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Query() filters: UsersFiltersDto,
  ): Promise<number> {
    return this.adminUsersService.countUsers(session, filters);
  }
}
