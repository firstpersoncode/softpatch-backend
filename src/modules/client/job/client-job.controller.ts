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
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { ClientJobDto, JobsFiltersDto } from '../client.dtos';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { ClientJobService } from './client-job.service';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('api/client/jobs')
export class ClientJobController {
  constructor(private readonly clientJobService: ClientJobService) {}

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<ClientJobEntity[]> {
    return this.clientJobService.getJobs(session, filters);
  }

  // delete bulk jobs endpoint
  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete()
  async deleteJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query('ids') ids: string,
  ): Promise<MessageDto> {
    await this.clientJobService.deleteJobs(session, ids.split(',').map(Number));
    return { message: 'Jobs deleted successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countJobs(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Query() filters: JobsFiltersDto,
  ): Promise<number> {
    return this.clientJobService.countJobs(session, filters);
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('create')
  async createJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    const test = await this.clientJobService.createJob(session, body);
    return { message: 'Job saved successfully', data: test.id };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadJobFile(
    @Query('jobId') jobId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.clientJobService.uploadJobFile(jobId, files);
    return { message: 'Job Files saved successfully' };
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
  ): Promise<ClientJobEntity> {
    return this.clientJobService.getJob(session, Number(id));
  }

  @Roles(['client'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put(':id')
  async updateJob(
    @Session('client')
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    @Param('id') id: string,
    @Body() body: ClientJobDto,
  ): Promise<MessageDto> {
    await this.clientJobService.updateJob(session, Number(id), body);
    return { message: 'Job updated successfully' };
  }
}
