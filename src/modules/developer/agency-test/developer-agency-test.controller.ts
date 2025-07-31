import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { DeveloperAgencyTestService } from './developer-agency-test.service';

@Controller('api/developer/agency-tests')
export class DeveloperAgencyTestController {
  constructor(
    private readonly developerAgencyTestService: DeveloperAgencyTestService,
  ) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getAgencyTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<OrganizationTestEntity[]> {
    return this.developerAgencyTestService.getTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getAgencyTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<OrganizationTestEntity> {
    return this.developerAgencyTestService.getTest(session, Number(id));
  }
}
