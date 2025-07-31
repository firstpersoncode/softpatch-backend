import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
import { AgencyOrganizationService } from './agency-organization.service';
import { OrganizationEntity } from 'src/entities/organization/organization.entity';

@Controller('api/agency/organization')
export class AgencyOrganizationController {
  constructor(
    private readonly agencyOrganizationService: AgencyOrganizationService,
  ) {}

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get()
  async getOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<OrganizationEntity> {
    return this.agencyOrganizationService.getOrganization(session);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post()
  async createOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.createOrganization(session, body);
    return { message: 'Organization created successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put()
  async updateOrganization(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.updateOrganization(session, body);
    return { message: 'Organization updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('members')
  async getMembers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      search?: string;
      page?: number;
      limit?: number;
      sort?: string;
      sortBy?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<AgencyEntity[]> {
    return this.agencyOrganizationService.getMembers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Get('members/count')
  async countMembers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      search?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<number> {
    return this.agencyOrganizationService.countMembers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Post('members/invite')
  async inviteMember(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      username: string;
      role: 'manager' | 'recruiter' | 'member';
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.inviteMember(session, body);
    return { message: 'Member invited successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Put('members/:id')
  async updateMemberRole(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      roles: {
        role: 'manager' | 'recruiter' | 'member';
      }[];
    },
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.updateMemberRole(
      session,
      Number(id),
      body.roles,
    );
    return { message: 'Member role updated successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete('members')
  async removeMember(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyOrganizationService.removeMember(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Members removed successfully' };
  }
}
