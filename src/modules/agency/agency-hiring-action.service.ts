import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { ClientJobRepository } from 'src/entities/client/client_job.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import { EntityManager } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { PipelineCandidateNoteFileRepository } from 'src/entities/pipeline/pipeline_candidate-note-files.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { addMinutes, format, setHours, setMinutes } from 'date-fns';
import { OrganizationTestRepository } from 'src/entities/organization/organization_test.entity';
import * as schedule from 'node-schedule';
@Injectable()
export class AgencyHiringActionService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly pipelineCandidateNoteFileRepository: PipelineCandidateNoteFileRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
    private readonly organizationTestRepository: OrganizationTestRepository,
  ) {}

  async updateCandidateStatus(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    status: PipelineCandidateStatusEntity['status'],
    message?: string,
  ): Promise<PipelineCandidateNoteEntity | null> {
    const STATUS_MESSAGES = {
      candidate: 'Change Candidate status to "Candidate"',
      reached_out: 'Change Candidate status to "Get in touch"',
      screening_scheduled: 'Change Candidate status to "Screening"',
      test_scheduled: 'Change Candidate status to "Skill Test"',
      shortlisted: 'Change Candidate status to "Shortlisted"',
      interview_scheduled: 'Change Candidate status to "Client Interview"',
      hired: 'Change Candidate status to "Hired"',
      rejected: 'Change Candidate status to "Rejected"',
    };

    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, organization: { id: organization.id } },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    return this.entityTransactionService.transaction<PipelineCandidateNoteEntity | null>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
          pipelineCandidateNoteRepository,
        } = this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: session.user,
          message: STATUS_MESSAGES[status],
        });

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];
        // await pipelineCandidateRepository.save(candidate);

        if (message) {
          const note = await pipelineCandidateNoteRepository.save({
            candidate,
            owner: session.user,
            message,
          });

          return note;
        }

        return null;
      },
    );
  }

  async addCandidateNote(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    message: string,
  ): Promise<PipelineCandidateNoteEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        developer: {
          user: true,
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    return this.pipelineCandidateNoteRepository.save({
      candidate: candidate,
      owner: session.user,
      message,
    });
  }

  async deleteCandidateNote(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    noteId: PipelineCandidateNoteEntity['id'],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    await this.pipelineCandidateNoteRepository.delete({
      id: noteId,
      candidate: { id: candidate.id },
    });
  }

  async uploadNoteFiles(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    noteId: number,
    files: any[],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const note = await this.pipelineCandidateNoteRepository.findOne({
      where: { id: noteId, candidate: { id: candidate.id } },
    });

    if (!note) throw new BadRequestException('Note is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateNoteFileRepository } =
          this.transactionalRepositories(entityManager);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await pipelineCandidateNoteFileRepository.save({
                name: file.originalname,
                location: fileLocation,
                note,
              });
            } catch (err) {
              console.error(err);
            }
          }
        }
      },
    );

    // const uploader = this.uploader.bind(this);

    // const inTenSeconds = new Date(new Date().getTime() + 10 * 1000);
    // NodeSchedule.scheduleJob(inTenSeconds, () => {
    //   uploader(files, test);
    // });
  }

  // actions
  async sendReachedOutEmail(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    message: {
      body: string;
      jobLink: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        job: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'reached_out',
          owner: session.user,
          message: 'Reached out email sent',
        });

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];

        // await pipelineCandidateRepository.save(candidate);
      },
    );

    const developer = candidate.developer;
    const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/jobs/${candidate.job.id}?candidate=${candidate.id}`;
    const body = message.body.replace('[jobLink]', jobLink);

    const emailTemplate = {
      subject: `New opportunity from ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have a new opportunity from ${agency.profile.company_name}!</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px; white-space: pre-wrap;">${body}</div>
      `,
    };
    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  async scheduleScreening(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    screeningSchedule: {
      date: Date;
      time: string;
      timezone: string;
      method: 'phone' | 'video';
      link: string;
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

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const scheduleData: any = {
          date: screeningSchedule.date,
          time: screeningSchedule.time,
          timezone: screeningSchedule.timezone,
          method: screeningSchedule.method,
          link: screeningSchedule.link,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'screening-schedule',
          data: scheduleData,
        };

        const lastLog = candidate.logs[candidate.logs.length - 1];
        if (
          lastLog.status === 'screening_scheduled' &&
          lastLog.feedback?.type === 'screening-schedule'
        ) {
          await pipelineCandidateStatusRepository.update(
            {
              id: lastLog.id,
            },
            {
              feedback,
            },
          );
        } else {
          await pipelineCandidateStatusRepository.save({
            candidate,
            owner: session.user,
            status: 'screening_scheduled',
            feedback,
            message: 'Screening scheduled',
          });
        }
      },
    );

    const developer = candidate.developer;

    const [hours, minutes] = screeningSchedule.time.split(':').map(Number);
    const startTime = setMinutes(
      setHours(new Date(), Number(hours)),
      Number(minutes),
    );
    const endTime = addMinutes(startTime, 30);

    const formattedDate = format(screeningSchedule.date, 'yyyyMMdd');
    const formattedTimeStart = `T${screeningSchedule.time.split(':').join('')}00`;
    const formattedTimeEnd = `T${format(endTime, 'HHmm')}00`;

    const qs = new URLSearchParams();
    qs.set('status', 'screening_scheduled');
    qs.set('candidate', candidate.id.toString());
    qs.set('job', candidate.job.id.toString());
    qs.set('schedule_time', screeningSchedule.time);
    qs.set('schedule_date', format(screeningSchedule.date, 'MM/dd/yyyy'));
    qs.set('event', `Initial Screening Call - ${agency.profile.company_name}`);
    qs.set(
      'dates',
      `${formattedDate}${formattedTimeStart}/${formattedDate}${formattedTimeEnd}`,
    );
    qs.set('ctz', screeningSchedule.timezone);
    if (screeningSchedule.method === 'video' && screeningSchedule.link) {
      qs.set('details', `Join the meeting at ${screeningSchedule.link}`);
    }

    const calendarLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/calendar?${qs.toString()}`;

    const methodInstructions = {
      phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via phone call.</p>
      <p style="font-size:14px;text-align:center;">Please check and provide your active phone number in this link below.</p>
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/msisdn/${candidate.job.id}?type=screening&caller=${agency.profile.company_name}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Confirm Phone Number</button></a></div>
      `,
      video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via video call.</p>
      <p style="font-size:14px;text-align:center;">Please use this link to join the video call.</p>
      <div style="margin-top:20px; font-size:14px;text-align:center;">Video call link: <a style="color: #6E8F59; text-decoration: underline;" href="${screeningSchedule.link}" target="_blank">${screeningSchedule.link}</a></div>
      `,
    };

    const emailTemplate = {
      subject: `Screening scheduled with ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have an initial screening scheduled.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        <p style="font-size:18px;text-align:center;">${agency.profile.company_name} has scheduled an initial screening for you.</p>
        <p style="font-size:14px;font-weight:600;text-align:center;">Date: ${format(screeningSchedule.date, 'MMM d, yyyy')}</p>
        <p style="font-size:14px;font-weight:600;text-align:center;">Time: ${screeningSchedule.time} (${screeningSchedule.timezone})</p>
        ${methodInstructions[screeningSchedule.method]}
        <p style="font-size:16px;text-align:center;">Add this event to your calendar and make sure you are available at the scheduled time.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${calendarLink}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Add to Calendar</button></a></div>
      </div>
      `,
    };

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  async updateScreeningSchedule(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    scheduleId: PipelineCandidateStatusEntity['id'],
    screeningSchedule: {
      date: Date;
      time: string;
      timezone: string;
      method: 'phone' | 'video';
      link: string;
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
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const scheduleData: any = {
      date: screeningSchedule.date,
      time: screeningSchedule.time,
      timezone: screeningSchedule.timezone,
      method: screeningSchedule.method,
      link: screeningSchedule.link,
    };

    const feedback: PipelineCandidateStatusEntity['feedback'] = {
      type: 'screening-schedule',
      data: scheduleData,
    };

    await this.pipelineCandidateStatusRepository.update(
      {
        id: scheduleId,
        candidate: {
          id: candidateId,
        },
        status: 'screening_scheduled',
      },
      {
        feedback,
      },
    );

    const developer = candidate.developer;

    const [hours, minutes] = screeningSchedule.time.split(':').map(Number);
    const startTime = setMinutes(
      setHours(new Date(), Number(hours)),
      Number(minutes),
    );
    const endTime = addMinutes(startTime, 30);

    const formattedDate = format(screeningSchedule.date, 'yyyyMMdd');
    const formattedTimeStart = `T${screeningSchedule.time.split(':').join('')}00`;
    const formattedTimeEnd = `T${format(endTime, 'HHmm')}00`;

    const qs = new URLSearchParams();
    qs.set('status', 'screening_scheduled');
    qs.set('candidate', candidate.id.toString());
    qs.set('job', candidate.job.id.toString());
    qs.set('schedule_time', screeningSchedule.time);
    qs.set('schedule_date', format(screeningSchedule.date, 'MM/dd/yyyy'));
    qs.set('event', `Initial Screening Call - ${agency.profile.company_name}`);
    qs.set(
      'dates',
      `${formattedDate}${formattedTimeStart}/${formattedDate}${formattedTimeEnd}`,
    );
    qs.set('ctz', screeningSchedule.timezone);
    if (screeningSchedule.method === 'video' && screeningSchedule.link) {
      qs.set('details', `Join the meeting at ${screeningSchedule.link}`);
    }

    const calendarLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/calendar?${qs.toString()}`;

    const methodInstructions = {
      phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via phone call.</p>
      <p style="font-size:14px;text-align:center;">Please check and provide your active phone number in this link below.</p>
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/msisdn/${candidate.job.id}?type=screening&caller=${agency.profile.company_name}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Confirm Phone Number</button></a></div>
      `,
      video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This initial screening will be conducted via video call.</p>
      <p style="font-size:14px;text-align:center;">Please use this link to join the video call.</p>
      <div style="margin-top:20px; font-size:14px;text-align:center;">Video call link: <a style="color: #6E8F59; text-decoration: underline;" href="${screeningSchedule.link}" target="_blank">${screeningSchedule.link}</a></div>
      `,
    };

    const emailTemplate = {
      subject: `Screening schedule updated by ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have an initial screening scheduled.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        <p style="font-size:18px;text-align:center;">${agency.profile.company_name} has updated the initial screening schedule for you.</p>
        <p style="font-size:14px;font-weight:600;text-align:center;">Date: ${format(screeningSchedule.date, 'MMM d, yyyy')}</p>
        <p style="font-size:14px;font-weight:600;text-align:center;">Time: ${screeningSchedule.time} (${screeningSchedule.timezone})</p>
        ${methodInstructions[screeningSchedule.method]}
        <p style="font-size:16px;text-align:center;">Add this event to your calendar and make sure you are available at the scheduled time.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${calendarLink}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Add to Calendar</button></a></div>
      </div>
      `,
    };

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  async scheduleSkillTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    skillTestSchedule: {
      date: Date;
      testId: number;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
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

    const test = await this.organizationTestRepository.findOne({
      where: {
        id: skillTestSchedule.testId,
        organization: { id: agency.organization.id },
      },
    });

    if (!test) throw new BadRequestException('Test is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const scheduleData: any = {
          date: skillTestSchedule.date,
          testId: skillTestSchedule.testId,
          job: candidate.job.id,
        };

        const feedback: PipelineCandidateStatusEntity['feedback'] = {
          type: 'test-schedule',
          data: scheduleData,
        };

        const lastLog = candidate.logs[candidate.logs.length - 1];
        if (
          lastLog.status === 'test_scheduled' &&
          lastLog.feedback?.type === 'test-schedule'
        ) {
          await pipelineCandidateStatusRepository.update(
            {
              id: lastLog.id,
            },
            {
              feedback,
            },
          );
        } else {
          await pipelineCandidateStatusRepository.save({
            candidate,
            owner: session.user,
            status: 'test_scheduled',
            feedback,
            message: 'Skill test scheduled',
          });
        }
      },
    );

    const developer = candidate.developer;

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
      <p style="text-align:center;font-size:24px;font-weight:600;">You have a new skill test scheduled.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        <p style="font-size:18px;text-align:center;">${agency.profile.company_name} has assigned ${test.title} skill test for you.</p>
        <p style="font-size:14px;font-weight:600;text-align:center;">Please complete the skill test by ${format(skillTestSchedule.date, 'MMM d, yyyy')}</p>
        <p style="font-size:16px;text-align:center;">You can access the skill test via this link:</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/tests/${test.id}/${candidate.job.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Access Skill Test</button></a></div>
        <p style="font-size:16px;text-align:center;">When you have finished the skill test, please submit it via the "Submit Test" button in the skill test page.</p>
        <p style="font-size:16px;text-align:center;">Test link will be available on your profile page until ${format(skillTestSchedule.date, 'MMM d, yyyy')}</p>
      </div>
      `,
    };

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  async sendShortlistedEmail(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    message: {
      body: string;
      jobLink: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        job: {
          client: {
            profile: true,
          },
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;
    const job = candidate.job;

    if (!job) throw new BadRequestException('Job is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'shortlisted',
          message: 'Shortlisted notification sent',
        });
      },
    );

    const clientCompany = job.client?.profile?.company_name;

    // const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/shortlisted/${job.id}`;
    // const body = message.body.replace('[jobLink]', jobLink);

    const emailTemplate = {
      subject: `${agency.profile.company_name} has shortlisted you for ${job.title}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have been shortlisted ${
        job?.title ? `for ${job?.title}` : ''
      } ${clientCompany ? `at ${clientCompany}` : ''}</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px; white-space: pre-wrap;">${message.body}</div>
      `,
    };

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  async sendRejectedEmail(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    message: {
      body: string;
      jobLink: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        job: {
          client: {
            profile: true,
          },
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;
    const job = candidate.job;

    if (!job) throw new BadRequestException('Job is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'rejected',
          message: 'Rejected notification sent',
        });
      },
    );

    const clientCompany = job.client?.profile?.company_name;

    const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/jobs`;
    const body = message.body.replace('[jobLink]', jobLink);

    const emailTemplate = {
      subject: `${agency.profile.company_name} has rejected you for ${job.title}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have been rejected ${
        job?.title ? `for ${job?.title}` : ''
      } ${clientCompany ? `at ${clientCompany}` : ''}</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px; white-space: pre-wrap;">${body}</div>
      `,
    };

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        console.error(err.message);
      }
    });
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      pipelineRepository: this.pipelineRepository.transactional(entityManager),
      pipelineCandidateRepository:
        this.pipelineCandidateRepository.transactional(entityManager),
      pipelineCandidateStatusRepository:
        this.pipelineCandidateStatusRepository.transactional(entityManager),
      pipelineCandidateNoteRepository:
        this.pipelineCandidateNoteRepository.transactional(entityManager),
      pipelineCandidateNoteFileRepository:
        this.pipelineCandidateNoteFileRepository.transactional(entityManager),
      clientJobRepository:
        this.clientJobRepository.transactional(entityManager),
    };
  }
}
