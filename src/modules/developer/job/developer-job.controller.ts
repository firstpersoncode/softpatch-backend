import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { DeveloperJobService } from './developer-job.service';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { MessageDto } from 'src/dtos/response.dtos';

@Controller('api/developer/jobs')
export class DeveloperJobController {
  constructor(private readonly developerJobService: DeveloperJobService) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async fetchJobs(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query()
    filters: {
      page: number;
      limit: number;
      frameworks?: string;
      search?: string;
      sortBy?: 'score' | 'updated_at';
    },
  ): Promise<ClientJobEntity[]> {
    return this.developerJobService.fetchJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countJobs(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query()
    filters: {
      frameworks?: string;
      search?: string;
    },
  ): Promise<number> {
    return this.developerJobService.countJobs(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':jobId')
  async fetchJob(@Param('jobId') jobId: string): Promise<ClientJobEntity> {
    return this.developerJobService.fetchJob(Number(jobId));
  }

  @UseGuards(HeaderGuard)
  @Get(':jobId/public')
  async fetchJobPublic(
    @Param('jobId') jobId: string,
  ): Promise<ClientJobEntity> {
    return this.developerJobService.fetchJobPublic(Number(jobId));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Patch(':jobId/apply')
  async applyToJob(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('jobId') jobId: string,
  ): Promise<MessageDto> {
    await this.developerJobService.applyToJob(session, Number(jobId));
    return { message: 'Job applied successfully' };
  }
}
