import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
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
import { AgencyTestDto } from '../agency.dtos';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AgencyTestService } from './agency-test.service';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import { AgencyRoles, AgencyRolesGuard } from 'src/guards/agency_roles.guard';
import {
  SkillTestWithQuestionsCount,
  TestsFiltersDto,
} from 'src/modules/developer/developer.dtos';
import { AgencySystemTestService } from './agency-system-test.service';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';

@Controller('api/agency/tests')
export class AgencyTestController {
  constructor(
    private readonly agencyTestService: AgencyTestService,
    private readonly agencySystemTestService: AgencySystemTestService,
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
  async getTests(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query('search') search: string,
  ): Promise<OrganizationTestEntity[]> {
    return this.agencyTestService.getTests(session, search);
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
  @Post('create')
  async createTest(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body() body: AgencyTestDto,
  ): Promise<MessageDto> {
    const test = await this.agencyTestService.createTest(session, body);
    return { message: 'Test saved successfully', data: test.id };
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
  @Post('files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadTestFiles(
    @Query('testId') testId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.agencyTestService.uploadTestFiles(testId, files);
    return { message: 'Test saved successfully' };
  }

  @Roles(['agency', 'client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('system')
  async getSystemTestsByIds(
    @Query('ids') ids: string,
  ): Promise<SkillTestEntity[]> {
    return this.agencySystemTestService.getTestsByIds(
      ids.trim().split(',').filter(Boolean).map(Number),
    );
  }

  @Roles(['agency', 'client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('system/:id')
  async getSystemTestById(
    @Param('id') id: string,
  ): Promise<SkillTestWithQuestionsCount> {
    return this.agencySystemTestService.getTestById(Number(id));
  }

  @Roles(['agency', 'client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('system/developer/:developerId')
  async getSystemTests(
    @Param('developerId') developerId: string,
    @Query() filters: TestsFiltersDto,
  ): Promise<SkillTestWithQuestionsCount[]> {
    return this.agencySystemTestService.getTests(Number(developerId), filters);
  }

  @Roles(['agency'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('system/developer/:developerId/count')
  async getSystemTestsCount(
    @Param('developerId') developerId: string,
    @Query() filters: TestsFiltersDto,
  ): Promise<number> {
    return this.agencySystemTestService.countTests(
      Number(developerId),
      filters,
    );
  }

  @Roles(['agency', 'client'])
  // @AgencyRoles(['leader', 'manager', 'recruiter'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    // AgencyRolesGuard,
  )
  @Get(':id')
  async getTest(@Param('id') id: string): Promise<OrganizationTestEntity> {
    return this.agencyTestService.getTest(Number(id));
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
  @Put(':id')
  async updateTest(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body() body: AgencyTestDto,
  ): Promise<MessageDto> {
    const test = await this.agencyTestService.updateTest(
      session,
      Number(id),
      body,
    );
    return { message: 'Test updated successfully', data: test.id };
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
  @Delete(':id')
  async deleteTest(@Param('id') id: string): Promise<MessageDto> {
    await this.agencyTestService.deleteTest(Number(id));
    return { message: 'Test deleted successfully' };
  }
}
