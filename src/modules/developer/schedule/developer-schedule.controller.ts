import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { MessageDto } from 'src/dtos/response.dtos';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ScheduleEntity } from 'src/entities/schedule/schedule.entity';
import { DeveloperScheduleService } from './developer-schedule.service';

@Controller('api/developer/schedules')
export class DeveloperScheduleController {
  constructor(
    private readonly developerScheduleService: DeveloperScheduleService,
  ) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async fetchSchedules(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    return this.developerScheduleService.getSchedules(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async fetchSchedule(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<ScheduleEntity> {
    return this.developerScheduleService.getSchedule(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post(':id')
  async bookTimeSlot(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Body()
    body: {
      candidateId: number;
      feedback: {
        msisdn?: string;
        message?: string;
      };
      slot: {
        start_at: Date;
        end_at: Date;
      };
    },
  ): Promise<MessageDto> {
    await this.developerScheduleService.bookTimeSlot(
      session,
      Number(id),
      Number(body.candidateId),
      body.slot,
      body.feedback,
    );

    return { message: 'Time slot booked successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('reset')
  async requestResetTimeSlot(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Body()
    body: {
      candidateId: number;
      message: string;
    },
  ): Promise<MessageDto> {
    await this.developerScheduleService.requestResetTimeSlot(
      session,
      Number(body.candidateId),
      body.message,
    );

    return { message: 'Time slot reset requested successfully' };
  }
}
