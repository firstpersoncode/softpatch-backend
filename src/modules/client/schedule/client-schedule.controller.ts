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
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { ClientScheduleService } from './client-schedule.service';

@Controller('api/client/schedules')
export class ClientScheduleController {
  constructor(private readonly clientScheduleService: ClientScheduleService) {}

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getSchedules(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query()
    filters: {
      types?: string;
      agency_ids?: string;
      start_at: Date;
      end_at: Date;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.clientScheduleService.getSchedules(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.clientScheduleService.getSchedule(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post()
  async createSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.createSchedule(session, body);
    return { message: 'Schedule created successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put(':id')
  async updateSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.updateSchedule(session, Number(id), body);
    return { message: 'Schedule updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put(':id/available-slots')
  async updateScheduleAvailableSlots(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<MessageDto> {
    await this.clientScheduleService.updateScheduleAvailableSlots(
      session,
      Number(id),
      body.available_slots,
    );
    return { message: 'Schedule available slots updated successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete(':id')
  async deleteSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    await this.clientScheduleService.deleteSchedule(session, Number(id));
    return { message: 'Schedule deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post(':id/interview/:candidateId')
  async scheduleInterview(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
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
    await this.clientScheduleService.scheduleInterview(
      session,
      Number(scheduleId),
      Number(candidateId),
      body,
    );
    return { message: 'Interview scheduled successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put(':id/interview/:candidateId/:interviewId')
  async updateInterviewSchedule(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') scheduleId: string,
    @Param('candidateId') candidateId: string,
    @Param('interviewId') interviewId: string,
    @Body()
    body: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<MessageDto> {
    await this.clientScheduleService.updateInterviewSchedule(
      session,
      Number(scheduleId),
      Number(candidateId),
      Number(interviewId),
      body,
    );
    return { message: 'Interview schedule updated successfully' };
  }
}
