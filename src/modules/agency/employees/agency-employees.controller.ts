import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
import { AgencyEmployeesService } from './agency-employees.service';

@Controller('api/agency/employees')
export class AgencyEmployeesController {
  constructor(
    private readonly agencyEmployeesService: AgencyEmployeesService,
  ) {}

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
  @Get()
  async getEmployees(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      page?: number;
      limit?: number;
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<ClientJobEntity[]> {
    return this.agencyEmployeesService.getEmployees(session, filters);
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
  @Get('count')
  async countEmployees(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<number> {
    return this.agencyEmployeesService.countEmployees(session, filters);
  }
}
