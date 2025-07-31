import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager, In, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { ScheduleSlotRepository } from 'src/entities/schedule/schedule_slot.entity';
import {
  ScheduleEntity,
  ScheduleRepository,
} from 'src/entities/schedule/schedule.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  endOfDay,
  format,
  isAfter,
  isBefore,
  isEqual,
  startOfDay,
} from 'date-fns';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { OrganizationTestRepository } from 'src/entities/organization/organization_test.entity';
import { DeveloperProfileRepository } from 'src/entities/developer/developer_profile.entity';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import { scheduleJob } from 'node-schedule';
import { MailDataRequired } from '@sendgrid/mail';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyRepository } from 'src/entities/agency/agency.entity';

@Injectable()
export class DeveloperScheduleService {
  constructor(
    private readonly entityTransactionService: EntityTransactionService,
    private readonly scheduleRepository: ScheduleRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly pipelineRepository: PipelineRepository,
    private readonly sendgridService: SendgridService,
    private readonly agencyRepository: AgencyRepository,
  ) {}

  async getSchedules(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
  ): Promise<{ [date: string]: ScheduleEntity[] }> {
    const developer = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        candidates: {
          developer: { id: developer.id },
        },
        finished: false,
      },
      relations: {
        organization: true,
        jobs: {
          client: true,
        },
      },
    });

    if (pipelines.length === 0) return {};

    const organizationIds = pipelines.map(
      (pipeline) => pipeline.organization.id,
    );
    const clientIds = pipelines
      .map((pipeline) => pipeline.jobs.map((job) => job.client.id))
      .flat();

    if (organizationIds.length === 0 && clientIds.length === 0) return {};

    const minPipelineStartAt = pipelines.reduce((acc, pipeline) => {
      return isBefore(new Date(pipeline.start_date), acc)
        ? new Date(pipeline.start_date)
        : acc;
    }, new Date());

    const maxPipelineEndAt = pipelines.reduce((acc, pipeline) => {
      return isAfter(new Date(pipeline.end_date), acc)
        ? new Date(pipeline.end_date)
        : acc;
    }, new Date());

    const schedules = await this.scheduleRepository.find({
      where: [
        ...(organizationIds.length > 0
          ? [
              {
                agency: {
                  organization: { id: In(organizationIds) },
                },
                start_at: LessThanOrEqual(endOfDay(maxPipelineEndAt)), // Schedule starts before/on filter end
                end_at: MoreThanOrEqual(startOfDay(minPipelineStartAt)), // Schedule ends after/on filter start
              },
            ]
          : []),
        ...(clientIds.length > 0
          ? [
              {
                client: {
                  id: In(clientIds),
                },
                start_at: LessThanOrEqual(endOfDay(maxPipelineEndAt)), // Schedule starts before/on filter end
                end_at: MoreThanOrEqual(startOfDay(minPipelineStartAt)), // Schedule ends after/on filter start
              },
            ]
          : []),
      ],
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
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    id: ScheduleEntity['id'],
  ): Promise<ScheduleEntity> {
    const developer = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        candidates: {
          developer: { id: developer.id },
        },
        finished: false,
      },
      relations: {
        organization: true,
        jobs: {
          client: true,
        },
      },
    });

    if (pipelines.length === 0)
      throw new NotFoundException('Schedule not found');

    const organizationIds = pipelines.map(
      (pipeline) => pipeline.organization.id,
    );
    const clientIds = pipelines
      .map((pipeline) => pipeline.jobs.map((job) => job.client.id))
      .flat();

    if (organizationIds.length === 0 && clientIds.length === 0)
      throw new NotFoundException('Schedule not found');

    const schedule = await this.scheduleRepository.findOne({
      where: [
        ...(organizationIds.length > 0
          ? [
              {
                id,
                agency: {
                  organization: { id: In(organizationIds) },
                },
              },
            ]
          : []),
        ...(clientIds.length > 0
          ? [
              {
                id,
                client: { id: In(clientIds) },
              },
            ]
          : []),
      ],
      relations: {
        agency: {
          profile: true,
          organization: true,
        },
        client: {
          profile: true,
        },
        selected_slots: true,
      },
    });

    if (!schedule) throw new NotFoundException('Schedule not found');

    return schedule;
  }

  async bookTimeSlot(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    scheduleId: ScheduleEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    slot: {
      start_at: Date;
      end_at: Date;
    },
    feedback: {
      msisdn?: string;
      message?: string;
    },
  ): Promise<void> {
    const developer = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, developer: { id: developer.id } },
      relations: {
        logs: true,
        pipeline: {
          organization: true,
        },
        job: {
          client: {
            user: true,
          },
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new NotFoundException('Candidate not found');

    const lastLog = candidate.logs[candidate.logs.length - 1];
    let feedbackType: PipelineCandidateStatusEntity['feedback']['type'];
    if (
      ![
        'screening_scheduled',
        'test_scheduled',
        'interview_scheduled',
      ].includes(lastLog.status)
    ) {
      throw new BadRequestException(
        'Candidate is not ready for booking time slot',
      );
    } else {
      feedbackType = lastLog.feedback?.type;

      if (
        !['screening-schedule', 'test-schedule', 'interview-schedule'].includes(
          feedbackType,
        )
      ) {
        throw new BadRequestException(
          'Candidate is not ready for booking time slot',
        );
      }
    }

    const schedule = await this.scheduleRepository.findOne({
      where: { id: scheduleId },
      relations: {
        selected_slots: true,
      },
    });

    if (!schedule) throw new NotFoundException('Schedule not found');

    const isPastSlot = isAfter(new Date(), new Date(slot.end_at));

    if (isPastSlot) {
      throw new BadRequestException('Slot is in the past');
    }

    const availableSlot = schedule.available_slots.find(
      (_slot) =>
        isEqual(new Date(_slot.start_at), new Date(slot.start_at)) &&
        isEqual(new Date(_slot.end_at), new Date(slot.end_at)),
    );

    if (!availableSlot) throw new NotFoundException('Slot not found');

    const selectedSlot = schedule.selected_slots.find(
      (_slot) =>
        isEqual(new Date(_slot.start_at), new Date(slot.start_at)) &&
        isEqual(new Date(_slot.end_at), new Date(slot.end_at)),
    );

    if (selectedSlot) throw new BadRequestException('Slot already selected');

    const STATUS_MESSAGES = {
      screening_scheduled: 'Screening scheduled',
      test_scheduled: 'Test Delivery scheduled',
      interview_scheduled: 'Interview scheduled',
    };

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          scheduleSlotRepository,
          pipelineCandidateStatusRepository,
          developerProfileRepository,
        } = this.transactionalRepositories(entityManager);

        const scheduleSlot = await scheduleSlotRepository.save({
          schedule,
          developer,
          start_at: slot.start_at,
          end_at: slot.end_at,
        });

        await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: lastLog.status,
          feedback: {
            type: (feedbackType +
              '-slot') as PipelineCandidateStatusEntity['feedback']['type'],
            data: {
              slot: {
                start_at: slot.start_at,
                end_at: slot.end_at,
              },
              testId: lastLog.feedback?.data?.testId,
              method: lastLog.feedback?.data?.method,
              job: lastLog.feedback?.data?.job,
              timezone: lastLog.feedback?.data?.timezone,
              link: lastLog.feedback?.data?.link,
              agency_id: lastLog.feedback?.data?.agency_id,
              client_id: lastLog.feedback?.data?.client_id,
              schedule_id: schedule.id,
              schedule_slot_id: scheduleSlot.id,
              message: feedback.message,
              msisdn: feedback.msisdn,
            },
          },
          message: STATUS_MESSAGES[lastLog.status],
        });

        if (feedback.msisdn) {
          await developerProfileRepository.update(developer.profile.id, {
            phonenumber: feedback.msisdn,
          });
        }
      },
    );

    if (
      feedbackType === 'screening-schedule' ||
      feedbackType === 'test-schedule'
    ) {
      const organization = candidate.pipeline.organization;

      const agencies = await this.agencyRepository.find({
        where: {
          organization: { id: organization.id },
          roles: { role: In(['leader', 'manager', 'recruiter']) },
        },
        relations: {
          user: true,
        },
      });

      const templates = [];
      for (const agency of agencies) {
        const emailTemplate = {
          subject: `${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}`,
          to: agency.user.username,
          html: `
          <div style="text-align: left;">
            <span style="vertical-align: middle;">
              <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
            </span>
            <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
          </div>
          <p style="text-align:center;font-size:24px;font-weight:600;">${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}</p>
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
          <div style="margin-top: 20px;">
          <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to check the candidate's schedule.</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${candidate.pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
          </div>
          `,
        };
        templates.push(emailTemplate);
      }

      const executeTime = new Date(Date.now() + 1000);
      scheduleJob(executeTime, async () => {
        for (const template of templates) {
          try {
            await this.sendgridService.send(template as MailDataRequired);
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (err) {
            // throw new InternalServerErrorException(err.message);
            console.log(err.message);
            continue;
          }
        }
      });
    } else if (feedbackType === 'interview-schedule') {
      const client = candidate.job.client;

      const emailTemplate = {
        subject: `${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}`,
        to: client.user.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
        <div style="margin-top: 20px;">
        <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to check the candidate's schedule.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_CLIENT_URI}/hiring/pipelines/${candidate.pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
        </div>
        `,
      };

      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.log(err.message);
      }
    }
  }

  async requestResetTimeSlot(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    candidateId: PipelineCandidateEntity['id'],
    message: string,
  ): Promise<void> {
    const developer = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, developer: { id: developer.id } },
      relations: {
        logs: true,
        pipeline: {
          organization: true,
        },
        job: {
          client: {
            user: true,
          },
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new NotFoundException('Candidate not found');

    const lastLog = candidate.logs[candidate.logs.length - 1];

    if (!lastLog) throw new NotFoundException('Candidate not found');

    const feedback = lastLog.feedback;
    const feedbackType = feedback.type;

    if (!feedbackType || !feedbackType.includes('slot')) {
      throw new BadRequestException(
        'Candidate is not ready for reset time slot',
      );
    }

    const STATUS_MESSAGES = {
      screening_scheduled: 'Screening reschedule requested',
      test_scheduled: 'Test Delivery reschedule requested',
      interview_scheduled: 'Interview reschedule requested',
    };

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);
        if (!feedbackType.includes('reset')) {
          await pipelineCandidateStatusRepository.update(lastLog.id, {
            feedback: {
              type: (feedbackType +
                '-reset') as PipelineCandidateStatusEntity['feedback']['type'],
              data: {
                ...feedback.data,
                message,
              },
            },
            message: STATUS_MESSAGES[lastLog.status],
          });
        }
      },
    );

    if (!feedbackType.includes('reset')) {
      if (
        feedbackType === 'screening-schedule-slot' ||
        feedbackType === 'test-schedule-slot'
      ) {
        const organization = candidate.pipeline.organization;

        const agencies = await this.agencyRepository.find({
          where: {
            organization: { id: organization.id },
            roles: { role: In(['leader', 'manager', 'recruiter']) },
          },
          relations: {
            user: true,
          },
        });

        const templates = [];
        for (const agency of agencies) {
          const emailTemplate = {
            subject: `${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}`,
            to: agency.user.username,
            html: `
            <div style="text-align: left;">
              <span style="vertical-align: middle;">
                <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
              </span>
              <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
            </div>
            <p style="text-align:center;font-size:24px;font-weight:600;">${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}</p>
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
            <div style="margin-top: 20px;">
            <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to check the candidate's schedule.</p>
            <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${candidate.pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
            </div>
            `,
          };
          templates.push(emailTemplate);
        }

        const executeTime = new Date(Date.now() + 1000);
        scheduleJob(executeTime, async () => {
          for (const template of templates) {
            try {
              await this.sendgridService.send(template as MailDataRequired);
              await new Promise((resolve) => setTimeout(resolve, 1000));
            } catch (err) {
              // throw new InternalServerErrorException(err.message);
              console.log(err.message);
              continue;
            }
          }
        });
      } else if (feedbackType === 'interview-schedule-slot') {
        const client = candidate.job.client;

        const emailTemplate = {
          subject: `${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}`,
          to: client.user.username,
          html: `
          <div style="text-align: left;">
            <span style="vertical-align: middle;">
              <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
            </span>
            <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
          </div>
          <p style="text-align:center;font-size:24px;font-weight:600;">${STATUS_MESSAGES[lastLog.status]} by Candidate ${session.user.username}</p>
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
          <div style="margin-top: 20px;">
          <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to check the candidate's schedule.</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_CLIENT_URI}/hiring/pipelines/${candidate.pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
          </div>
          `,
        };

        try {
          await this.sendgridService.send(emailTemplate as MailDataRequired);
        } catch (err) {
          console.log(err.message);
        }
      }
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
      developerProfileRepository:
        this.developerProfileRepository.transactional(entityManager),
    };
  }
}
