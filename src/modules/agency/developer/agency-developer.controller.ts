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
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import {
  DeveloperDto,
  DevelopersFiltersDto,
  InvitedDeveloperDto,
} from '../agency.dtos';
import { AgencyDevelopersService } from './agency-developers.service';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { AgencyDeveloperProfileService } from './agency-developer-profile.service';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';

@Controller('api/agency/developers')
export class AgencyDeveloperController {
  constructor(
    private readonly agencyDevelopersService: AgencyDevelopersService,
    private readonly agencyDeveloperProfileService: AgencyDeveloperProfileService,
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
  async getDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<DeveloperEntity[]> {
    return this.agencyDevelopersService.getDevelopers(session, filters);
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter', 'member'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorUsernameGuard,
    AgencyRolesGuard,
  )
  @Post()
  async inviteDeveloper(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: InvitedDeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.inviteDeveloper(session, body);
    return { message: 'Developer invited successfully' };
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
  @Put()
  async reinviteDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.reinviteDevelopers(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Developers reinvited successfully' };
  }

  @Roles(['agency'])
  @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    AgencyRolesGuard,
  )
  @Delete()
  async deleteDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.agencyDevelopersService.deleteDevelopers(
      session,
      ids.split(',').map(Number),
    );
    return { message: 'Developers deleted successfully' };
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
  @Get('count')
  async countDevelopers(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query() filters: DevelopersFiltersDto,
  ): Promise<number> {
    return this.agencyDevelopersService.countDevelopers(session, filters);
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
  @Get(':id')
  async getDeveloper(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<DeveloperEntity> {
    return this.agencyDevelopersService.getDeveloper(session, Number(id));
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
  @Post(':id')
  async saveDeveloperProfile(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body() body: DeveloperDto,
  ): Promise<MessageDto> {
    await this.agencyDeveloperProfileService.saveProfile(
      session,
      Number(id),
      body,
    );
    return { message: 'Profile saved successfully' };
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
  @Post(':id/organization')
  async saveDeveloperOrgProfile(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      location?: string;
      skills?:
        | {
            id?: number;
            name: string;
            created_at?: Date | string;
          }[]
        | null
        | undefined;
    },
  ): Promise<MessageDto> {
    await this.agencyDeveloperProfileService.saveOrgProfile(
      session,
      Number(id),
      body,
    );
    return { message: 'Org Profile saved successfully' };
  }
}
