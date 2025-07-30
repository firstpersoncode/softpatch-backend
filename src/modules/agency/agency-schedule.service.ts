import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EntityManager,
  MoreThanOrEqual,
  LessThanOrEqual,
  IsNull,
  In,
  Not,
} from 'typeorm';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { ScheduleSlotRepository } from 'src/entities/schedule/schedule_slot.entity';
import {
  ScheduleEntity,
  ScheduleRepository,
} from 'src/entities/schedule/schedule.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { endOfDay, format, isWithinInterval, startOfDay } from 'date-fns';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { MailDataRequired } from '@sendgrid/mail';
import { SendgridService } from 'src/services/sendgrid.service';
import { OrganizationTestRepository } from 'src/entities/organization/organization_test.entity';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';

@Injectable()
export class AgencyScheduleService {
  constructor(
    private readonly entityTransactionService: EntityTransactionService,
    private readonly scheduleRepository: ScheduleRepository,
    private readonly sendgridService: SendgridService,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly pipelineRepository: PipelineRepository,
  ) {}

  async getSchedules(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    filters: {
      types: string;
      agency_ids?: string;
      start_at: Date;
      end_at: Date;
      filter?: string;
    },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    if (!filters.start_at || !filters.end_at)
      throw new BadRequestException('Start and end dates are required');

    filters.start_at = new Date(filters.start_at);
    filters.end_at = new Date(filters.end_at);

    if (filters.start_at > filters.end_at)
      throw new BadRequestException('Start date must be before end date');

    const agency = session.user.entity;

    const organization = agency.organization;

    if (!organization) return {};

    const agencyRoles = agency.roles;

    const isLeaderOrManager = agencyRoles.some(
      (role) => role.role === 'leader' || role.role === 'manager',
    );

    if (!filters.types || !filters.types.length) {
      return {};
    }

    const pipelines = await this.pipelineRepository.find({
      where: {
        organization: { id: organization.id },
        finished: false,
      },
      relations: {
        jobs: {
          client: true,
        },
      },
    });

    let clientIds: number[] = [];

    if (pipelines.length > 0) {
      clientIds = pipelines
        .map((pipeline) => pipeline.jobs.map((job) => job.client.id))
        .flat();
    }

    const wheres: any[] = [
      ...(clientIds.length > 0
        ? [
            {
              type: In(
                filters.types
                  .split(',')
                  .map((type) => type as ScheduleEntity['type']),
              ),
              client: In(clientIds),
              start_at: LessThanOrEqual(endOfDay(filters.end_at)), // Schedule starts before/on filter end
              end_at: MoreThanOrEqual(startOfDay(filters.start_at)), // Schedule ends after/on filter start
            },
          ]
        : []),
      {
        type: In(
          filters.types
            .split(',')
            .map((type) => type as ScheduleEntity['type']),
        ),
        agency: isLeaderOrManager
          ? {
              organization: { id: organization.id },
              ...(filters.agency_ids
                ? { id: In(filters.agency_ids.split(',').map(Number)) }
                : {}),
            }
          : filters.filter && filters.filter === 'feedback'
            ? {
                organization: { id: organization.id },
              }
            : {
                id: agency.id,
              },
        start_at: LessThanOrEqual(endOfDay(filters.end_at)), // Schedule starts before/on filter end
        end_at: MoreThanOrEqual(startOfDay(filters.start_at)), // Schedule ends after/on filter start
      },
    ];

    const schedules = await this.scheduleRepository.find({
      where: wheres,
      relations: {
        agency: {
          profile: true,
        },
        client: {
          profile: true,
        },
      },
    });

    if (!schedules.length) return {};

    const groupByDate = schedules.reduce((acc, schedule) => {
      const date = format(new Date(schedule.start_at), 'yyyy-MM-dd');
      if (!acc[date]) acc[date] = [];
      acc[date].push(schedule);
      return acc;
    }, {});

    return groupByDate;
  }

  async getSchedule(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: ScheduleEntity['id'],
  ): Promise<ScheduleEntity> {
    const agency = session.user.entity;

    const agencyRoles = agency.roles;

    const isLeaderOrManager = agencyRoles.some(
      (role) => role.role === 'leader' || role.role === 'manager',
    );

    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const pipelines = await this.pipelineRepository.find({
      where: {
        organization: { id: organization.id },
      },
      relations: {
        jobs: {
          client: true,
        },
      },
    });

    let clientIds: number[] = [];

    if (pipelines.length > 0) {
      clientIds = pipelines
        .map((pipeline) => pipeline.jobs.map((job) => job.client.id))
        .flat();
    }

    const wheres: any[] = [
      {
        id,
        client: IsNull(),
        agency: isLeaderOrManager
          ? { organization: { id: organization.id } }
          : { id: agency.id },
      },
      {
        id,
        agency: IsNull(),
        client: In(clientIds),
      },
    ];

    const schedule = await this.scheduleRepository.findOne({
      where: wheres,
      relations: {
        agency: {
          profile: true,
          roles: true,
        },
        selected_slots: {
          developer: true,
        },
      },
      order: {
        selected_slots: {
          start_at: 'ASC',
        },
      },
    });

    if (!schedule) throw new NotFoundException('Schedule not found');

    if (schedule.selected_slots.length) {
      const candidates = await this.pipelineCandidateRepository.find({
        where: {
          developer: {
            id: In(schedule.selected_slots.map((slot) => slot.developer.id)),
          },
        },
        relations: {
          developer: {
            profile: true,
          },
          pipeline: {
            organization: true,
            owner: true,
          },
          job: {
            client: {
              profile: true,
            },
          },
        },
      });

      schedule.selected_slots = schedule.selected_slots.map((slot) => {
        const candidate = candidates.find(
          (candidate) => candidate.developer.id === slot.developer.id,
        );
        return { ...slot, candidate };
      });
    }

    return schedule;
  }

  async createSchedule(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    schedule: {
      type: ScheduleEntity['type'];
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
      available_slots: ScheduleEntity['available_slots'];
    },
  ): Promise<void> {
    if (!schedule.start_at || !schedule.end_at)
      throw new BadRequestException('Start and end dates are required');

    schedule.start_at = new Date(schedule.start_at);
    schedule.end_at = new Date(schedule.end_at);

    if (schedule.start_at > schedule.end_at)
      throw new BadRequestException('Start date must be before end date');

    if (!schedule.available_slots.length)
      throw new BadRequestException('Available slots are required');
    else {
      try {
        schedule.available_slots = schedule.available_slots
          .map((slot) => {
            if (!slot.start_at || !slot.end_at)
              throw new Error('Start and end dates are required');

            slot.start_at = new Date(slot.start_at);
            slot.end_at = new Date(slot.end_at);

            if (slot.start_at > slot.end_at)
              throw new Error('Start date must be before end date');

            return slot;
          })
          .filter((slot) => {
            return (
              isWithinInterval(slot.start_at, {
                start: schedule.start_at,
                end: schedule.end_at,
              }) &&
              isWithinInterval(slot.end_at, {
                start: schedule.start_at,
                end: schedule.end_at,
              })
            );
          });
      } catch (error) {
        throw new BadRequestException(
          `Invalid available slots: ${error.message}`,
        );
      }
    }

    const agency = session.user.entity;

    return this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { scheduleRepository } =
          this.transactionalRepositories(entityManager);

        await scheduleRepository.save({
          ...schedule,
          agency,
        });
      },
    );
  }

  async updateSchedule(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: ScheduleEntity['id'],
    schedule: {
      title: string;
      description: string;
      start_at: Date;
      end_at: Date;
    },
  ): Promise<void> {
    if (!schedule.start_at || !schedule.end_at)
      throw new BadRequestException('Start and end dates are required');

    schedule.start_at = new Date(schedule.start_at);
    schedule.end_at = new Date(schedule.end_at);

    if (schedule.start_at > schedule.end_at)
      throw new BadRequestException('Start date must be before end date');

    const agency = session.user.entity;

    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const agencyRoles = agency.roles;

    const isLeaderOrManager = agencyRoles.some(
      (role) => role.role === 'leader' || role.role === 'manager',
    );

    const scheduleEntity = await this.scheduleRepository.findOne({
      where: {
        id,
        agency: isLeaderOrManager
          ? { organization: { id: organization.id } }
          : { id: agency.id },
      },
    });

    if (!scheduleEntity) throw new NotFoundException('Schedule not found');

    return this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { scheduleRepository } =
          this.transactionalRepositories(entityManager);

        await scheduleRepository.update(id, {
          ...schedule,
        });
      },
    );
  }

  async updateScheduleAvailableSlots(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: ScheduleEntity['id'],
    available_slots: ScheduleEntity['available_slots'],
  ): Promise<void> {
    const agency = session.user.entity;

    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const agencyRoles = agency.roles;

    const isLeaderOrManager = agencyRoles.some(
      (role) => role.role === 'leader' || role.role === 'manager',
    );

    const scheduleEntity = await this.scheduleRepository.findOne({
      where: {
        id,
        agency: isLeaderOrManager
          ? { organization: { id: organization.id } }
          : { id: agency.id },
      },
    });

    if (!scheduleEntity) throw new NotFoundException('Schedule not found');

    if (!available_slots.length)
      throw new BadRequestException('Available slots are required');
    else {
      try {
        available_slots = available_slots
          .map((slot) => {
            if (!slot.start_at || !slot.end_at)
              throw new Error('Start and end dates are required');

            slot.start_at = new Date(slot.start_at);
            slot.end_at = new Date(slot.end_at);

            if (slot.start_at > slot.end_at)
              throw new Error('Start date must be before end date');

            return slot;
          })
          .filter((slot) => {
            return (
              isWithinInterval(slot.start_at, {
                start: new Date(scheduleEntity.start_at),
                end: new Date(scheduleEntity.end_at),
              }) &&
              isWithinInterval(slot.end_at, {
                start: new Date(scheduleEntity.start_at),
                end: new Date(scheduleEntity.end_at),
              })
            );
          });
      } catch (error) {
        throw new BadRequestException(
          `Invalid available slots: ${error.message}`,
        );
      }
    }

    return this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { scheduleRepository } =
          this.transactionalRepositories(entityManager);

        await scheduleRepository.update(id, {
          available_slots,
        });
      },
    );
  }

  async deleteSchedule(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: ScheduleEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;

    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const agencyRoles = agency.roles;

    const isLeaderOrManager = agencyRoles.some(
      (role) => role.role === 'leader' || role.role === 'manager',
    );

    const scheduleEntity = await this.scheduleRepository.findOne({
      where: {
        id,
        agency: isLeaderOrManager
          ? { organization: { id: organization.id } }
          : { id: agency.id },
      },
    });

    if (!scheduleEntity) throw new NotFoundException('Schedule not found');

    return this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { scheduleRepository } =
          this.transactionalRepositories(entityManager);

        await scheduleRepository.delete(scheduleEntity.id);
      },
    );
  }

  async scheduleScreening(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    scheduleId: ScheduleEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    screening: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
          profile: true,
        },
        job: true,
        logs: true,
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const schedule = await this.scheduleRepository.findOne({
      where: {
        id: scheduleId,
        agency: { id: agency.id },
      },
    });

    if (!schedule) throw new BadRequestException('Schedule is required');

    let screeningLogId: PipelineCandidateStatusEntity['id'];

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const scheduleData: any = {
          method: screening.method,
          link: screening.link,
          timezone: screening.timezone,
          job: candidate.job.id,
          schedule_id: schedule.id,
          message: `Please set the schedule by clicking the action button below and select one of the available slots provided to book your initial screening session with ${agency.profile.company_name}.`,
          agency_id: agency.id,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'screening-schedule',
          data: scheduleData,
        };

        const screeningLog = await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'screening_scheduled',
          feedback,
          message: 'Screening scheduler sent',
        });

        screeningLogId = screeningLog.id;
      },
    );

    const developer = candidate.developer;

    const methodInstructions = {
      phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via phone call.</p>
      <p style="font-size:14px;text-align:center;">Please check and provide your active phone number</p>
      `,
      video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via video call.</p>
      `,
    };

    const emailTemplate = {
      subject: `Screening with ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You are invited to an initial screening with ${agency.profile.company_name}.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        ${methodInstructions[screening.method]}
        <p style="font-size:16px;text-align:center;">Please click the button below to check the details and book your slot for the screening.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/schedule/${schedule.id}?candidate=${candidate.id}&method=${screening.method}&log=${screeningLogId}&caller=${agency.profile.company_name}&job=${candidate.job.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Book Your Slot</button></a></div>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      console.error(err.message);
    }
  }

  async updateScreening(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    scheduleId: ScheduleEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    screeningLogId: PipelineCandidateStatusEntity['id'],
    screening: {
      method: 'phone' | 'video';
      link: string;
      timezone: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: {
        id: candidateId,
        pipeline: { organization: { id: organization.id } },
      },
      relations: {
        developer: {
          user: true,
        },
        job: true,
        logs: true,
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const log = await this.pipelineCandidateStatusRepository.findOne({
      where: {
        id: screeningLogId,
        candidate: { id: candidateId },
      },
    });

    if (!log) throw new BadRequestException('Screening log is required');

    const schedule = await this.scheduleRepository.findOne({
      where: {
        id: scheduleId,
        agency: { id: agency.id },
      },
    });

    if (!schedule) throw new BadRequestException('Schedule is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository, scheduleSlotRepository } =
          this.transactionalRepositories(entityManager);

        const candidateScreeningLogs =
          await pipelineCandidateStatusRepository.find({
            where: {
              candidate: { id: candidate.id },
              owner: { id: candidate.developer?.user?.id },
              status: 'screening_scheduled',
            },
            order: {
              created_at: 'ASC',
            },
          });

        const logForSlots = candidateScreeningLogs.filter(
          (log) =>
            log.feedback?.data &&
            log.feedback.type === 'screening-schedule-slot',
        );

        const lastLogForSlots = logForSlots[logForSlots.length - 1];

        if (lastLogForSlots) {
          await scheduleSlotRepository.delete({
            id: lastLogForSlots.feedback.data.schedule_slot_id,
          });
        }

        const scheduleData: any = {
          method: screening.method,
          link: screening.link,
          job: candidate.job.id,
          timezone: screening.timezone,
          schedule_id: schedule.id,
          message: `Please set the schedule by clicking the action button below and select one of the available slots provided to book your initial screening session with ${agency.profile.company_name}.`,
          agency_id: agency.id,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'screening-schedule',
          data: scheduleData,
        };

        await pipelineCandidateStatusRepository.update(
          {
            id: log.id,
            candidate: {
              id: candidate.id,
            },
            status: 'screening_scheduled',
          },
          {
            feedback,
            message: 'Screening scheduler updated',
          },
        );
      },
    );

    const developer = candidate.developer;

    const methodInstructions = {
      phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via phone call.</p>
      <p style="font-size:14px;text-align:center;">Please check and provide your active phone number.</p>
      `,
      video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via video call.</p>
      `,
    };

    const emailTemplate = {
      subject: `Updated Screening with ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">Your initial screening with ${agency.profile.company_name} has been updated.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        ${methodInstructions[screening.method]}
        <p style="font-size:16px;text-align:center;">Please click the button below to check the details and book your slot for the screening.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/schedule/${schedule.id}?candidate=${candidate.id}&method=${screening.method}&log=${log.id}&caller=${agency.profile.company_name}&job=${candidate.job.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Book Your Slot</button></a></div>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      console.error(err.message);
    }
  }

  async scheduleTestDelivery(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    scheduleId: ScheduleEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    test: {
      method: 'upload' | 'deploy' | 'repository';
      timezone: string;
      testId: number;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
          profile: true,
        },
        job: true,
        logs: true,
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const schedule = await this.scheduleRepository.findOne({
      where: {
        id: scheduleId,
        agency: { id: agency.id },
      },
    });

    if (!schedule) throw new BadRequestException('Schedule is required');

    const testEntity = await this.organizationTestRepository.findOne({
      where: {
        id: test.testId,
        organization: { id: agency.organization.id },
      },
    });

    if (!testEntity) throw new BadRequestException('Test is required');

    let testLogId: PipelineCandidateStatusEntity['id'];

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const scheduleData: any = {
          testId: testEntity.id,
          method: test.method,
          job: candidate.job.id,
          schedule_id: schedule.id,
          timezone: test.timezone,
          message: `Please set the delivery date to finish the skill test from ${agency.profile.company_name} by clicking the action button below and select one of the available slots provided to book your delivery date.`,
          agency_id: agency.id,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'test-schedule',
          data: scheduleData,
        };

        const testLog = await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'test_scheduled',
          feedback,
          message: 'Test Delivery scheduler sent',
        });

        testLogId = testLog.id;
      },
    );

    const developer = candidate.developer;

    const methodInstructions = {
      upload: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect a zip file of the source code.</p>
        <p style="font-size:14px;text-align:center;">Compress your source code into a zip file and upload it via the "Submit Test" button in the skill test page.</p>
        `,
      deploy: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect to be deployed and live on the server.</p>
        <p style="font-size:14px;text-align:center;">Deploy to any server you prefer. Then you can provide the link via the "Submit Test" button in the skill test page.</p>
        `,
      repository: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect to have a repository link.</p>
        <p style="font-size:14px;text-align:center;">Setup repository and push your code to the repository. You can provide the repository link via the "Submit Test" button in the skill test page.</p>
        `,
    };

    const emailTemplate = {
      subject: `${agency.profile.company_name} assigned a skill test`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">${agency.profile.company_name} has assigned ${testEntity.title} skill test for you.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        ${methodInstructions[test.method]}
        <p style="font-size:16px;text-align:center;">You can access the skill test via this link:</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/schedule/${schedule.id}?candidate=${candidate.id}&log=${testLogId}&job=${candidate.job.id}&method=${test.method}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Access Skill Test</button></a></div>
        <p style="font-size:16px;text-align:center;">Please check the details and set the delivery date.</p>
        <p style="font-size:16px;text-align:center;">Make sure you complete and submit the test before the delivery date.</p>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      console.error(err.message);
    }
  }

  async updateTestDelivery(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    scheduleId: ScheduleEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    testLogId: PipelineCandidateStatusEntity['id'],
    test: {
      method: 'upload' | 'deploy' | 'repository';
      timezone: string;
      testId: number;
    },
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: {
        id: candidateId,
        pipeline: { organization: { id: organization.id } },
      },
      relations: {
        developer: {
          user: true,
        },
        job: true,
        logs: true,
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const log = await this.pipelineCandidateStatusRepository.findOne({
      where: {
        id: testLogId,
        candidate: { id: candidateId },
      },
    });

    if (!log) throw new BadRequestException('Test log is required');

    const schedule = await this.scheduleRepository.findOne({
      where: {
        id: scheduleId,
        agency: { id: agency.id },
      },
    });

    if (!schedule) throw new BadRequestException('Schedule is required');

    const testEntity = await this.organizationTestRepository.findOne({
      where: {
        id: test.testId,
        organization: { id: organization.id },
      },
    });

    if (!testEntity) throw new BadRequestException('Test is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository, scheduleSlotRepository } =
          this.transactionalRepositories(entityManager);

        const candidateTestDeliveryLogs =
          await pipelineCandidateStatusRepository.find({
            where: {
              candidate: { id: candidate.id },
              owner: { id: candidate.developer?.user?.id },
              status: 'test_scheduled',
            },
            order: {
              created_at: 'ASC',
            },
          });

        const logForSlots = candidateTestDeliveryLogs.filter(
          (log) =>
            log.feedback?.data && log.feedback.type === 'test-schedule-slot',
        );

        const lastLogForSlots = logForSlots[logForSlots.length - 1];

        if (lastLogForSlots) {
          await scheduleSlotRepository.delete({
            id: lastLogForSlots.feedback.data.schedule_slot_id,
          });
        }

        const scheduleData: any = {
          method: test.method,
          testId: testEntity.id,
          job: candidate.job.id,
          timezone: test.timezone,
          schedule_id: schedule.id,
          message: `Please set the delivery date to finish the skill test from ${agency.profile.company_name} by clicking the action button below and select one of the available slots provided to book your delivery date.`,
          agency_id: agency.id,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'test-schedule',
          data: scheduleData,
        };

        await pipelineCandidateStatusRepository.update(
          {
            id: log.id,
            candidate: {
              id: candidate.id,
            },
            status: 'test_scheduled',
          },
          {
            feedback,
            message: 'Test Delivery scheduler updated',
          },
        );
      },
    );

    const developer = candidate.developer;

    const methodInstructions = {
      upload: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect a zip file of the source code.</p>
        <p style="font-size:14px;text-align:center;">Compress your source code into a zip file and upload it via the "Submit Test" button in the skill test page.</p>
        `,
      deploy: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect to be deployed and live on the server.</p>
        <p style="font-size:14px;text-align:center;">Deploy to any server you prefer. Then you can provide the link via the "Submit Test" button in the skill test page.</p>
        `,
      repository: `<p style="font-size:14px;text-align:center;margin-top:20px;">This skill test expect to have a repository link.</p>
        <p style="font-size:14px;text-align:center;">Setup repository and push your code to the repository. You can provide the repository link via the "Submit Test" button in the skill test page.</p>
        `,
    };

    const emailTemplate = {
      subject: `${agency.profile.company_name} updated a skill test`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">${agency.profile.company_name} has updated ${testEntity.title} skill test for you.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        ${methodInstructions[test.method]}
        <p style="font-size:16px;text-align:center;">You can access the skill test via this link:</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/schedule/${schedule.id}?candidate=${candidate.id}&log=${log.id}&job=${candidate.job.id}&method=${test.method}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Access Skill Test</button></a></div>
        <p style="font-size:16px;text-align:center;">Please check the details and set the delivery date.</p>
        <p style="font-size:16px;text-align:center;">Make sure you complete and submit the test before the delivery date.</p>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      console.error(err.message);
    }
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      scheduleRepository: this.scheduleRepository.transactional(entityManager),
      scheduleSlotRepository:
        this.scheduleSlotRepository.transactional(entityManager),
      pipelineCandidateStatusRepository:
        this.pipelineCandidateStatusRepository.transactional(entityManager),
      organizationTestRepository:
        this.organizationTestRepository.transactional(entityManager),
    };
  }
}
