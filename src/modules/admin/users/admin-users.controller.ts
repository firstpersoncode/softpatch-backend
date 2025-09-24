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
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { InvitedUserDto, UsersFiltersDto } from '../admin.dtos';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { AdminUsersService } from './admin-users.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AdminRoles, AdminRolesGuard } from 'src/guards/admin_roles.guard';
import { ClientEntity } from 'src/entities/client/client.entity';

@Controller('api/admin/users')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getUsers(
    @Session('admin')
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
  @Post()
  async inviteUser(@Body() body: InvitedUserDto): Promise<MessageDto> {
    await this.adminUsersService.inviteUser(body);
    return { message: 'User invited successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put()
  async resendInvite(@Query('ids') ids: string): Promise<MessageDto> {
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
  @Delete()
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
  @Delete('access')
  async revokeUsers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.revokeUsers(ids.split(',').map(Number));
    return { message: 'Users revoked successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countUsers(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Query() filters: UsersFiltersDto,
  ): Promise<number> {
    return this.adminUsersService.countUsers(session, filters);
  }
}
