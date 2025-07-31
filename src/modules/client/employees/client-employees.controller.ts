import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { ClientEmployeesService } from './client-employees.service';
import { DeveloperEmploymentEntity } from 'src/entities/developer/developer_employment.entity';

@Controller('api/client/employees')
export class ClientEmployeesController {
  constructor(
    private readonly clientEmployeesService: ClientEmployeesService,
  ) {}

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getEmployees(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    return this.clientEmployeesService.getEmployees(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countEmployees(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    return this.clientEmployeesService.countEmployees(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getEmployeeDetails(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<DeveloperEmploymentEntity> {
    return this.clientEmployeesService.getEmployeeDetails(session, Number(id));
  }
}
