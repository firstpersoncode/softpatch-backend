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
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { AgencyScheduleService } from './agency-schedule.service';
// import { AnyFilesInterceptor } from '@nestjs/platform-express';

@Controller('api/agency/schedules')
export class AgencyScheduleController {
  constructor(private readonly agencyScheduleService: AgencyScheduleService) {}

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
  async getSchedules(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Query()
    filters: {
      types: string;
      agency_ids?: string;
      start_at: Date;
      end_at: Date;
      filter?: string;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.agencyScheduleService.getSchedules(session, filters);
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
  @Get(':id')
  async getSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.agencyScheduleService.getSchedule(session, Number(id));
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
  @Post()
  async createSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Body()
    body: {
      type: ScheduleEntity['type'];
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.createSchedule(session, body);
    return { message: 'Schedule created successfully' };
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
  async updateSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateSchedule(session, Number(id), body);
    return { message: 'Schedule updated successfully' };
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
  @Put(':id/available-slots')
  async updateScheduleAvailableSlots(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateScheduleAvailableSlots(
      session,
      Number(id),
      body.available_slots,
    );
    return { message: 'Schedule available slots updated successfully' };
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
  async deleteSchedule(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.agencyScheduleService.deleteSchedule(session, Number(id));
    return { message: 'Schedule deleted successfully' };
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
  @Post(':id/screening/:candidateId')
  async scheduleScreening(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.scheduleScreening(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Screening scheduled successfully' };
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
  @Put(':id/screening/:candidateId/:screeningId')
  async updateScreening(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('screeningId') screeningId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateScreening(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(screeningId),
      body,
    );
    return { message: 'Screening schedule updated successfully' };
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
  @Post(':id/test-delivery/:candidateId')
  async scheduleTestDelivery(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Body()
    body: {
      method: 'upload' | 'deploy' | 'repository';
      testId: number;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.scheduleTestDelivery(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Test delivery scheduled successfully' };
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
  @Put(':id/test-delivery/:candidateId/:testId')
  async updateTestDelivery(
    @Session('agency')
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('testId') testId: string,
    @Body()
    body: {
      method: 'upload' | 'deploy' | 'repository';
      testId: number;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.agencyScheduleService.updateTestDelivery(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(testId),
      body,
    );
    return { message: 'Test delivery schedule updated successfully' };
  }
}
