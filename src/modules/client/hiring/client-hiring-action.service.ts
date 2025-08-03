import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { ClientEntity } from 'src/entities/client/client.entity';
import { DeveloperEmploymentRepository } from 'src/entities/developer/developer_employment.entity';
import { ScheduleSlotRepository } from 'src/entities/schedule/schedule_slot.entity';

@Injectable()
export class ClientHiringActionService {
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
    private readonly developerEmploymentRepository: DeveloperEmploymentRepository,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
  ) {}

  async updateCandidateStatus(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    status: PipelineCandidateStatusEntity['status'],
    message?: string,
  ): Promise<PipelineCandidateNoteEntity | null> {
    const STATUS_MESSAGES = {
      candidate: 'Listed as candidate',
      reached_out: 'Moved to reaching out stage',
      screening_scheduled: 'Moved to screening stage',
      test_scheduled: 'Moved to testing stage',
      shortlisted: 'Shortlisted',
      interview_scheduled: 'Moved to interview stage',
      hired: 'Hired',
      rejected: 'Rejected',
    };

    const client = session.user.entity;

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, jobs: { client: { id: client.id } } },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        // status: true,
        logs: true,
        job: true,
        developer: {
          profile: true,
        },
      },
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
          developerEmploymentRepository,
          scheduleSlotRepository,
        } = this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: session.user,
          message: STATUS_MESSAGES[status],
        });

        const slotLogs = candidate.logs.filter(
          (log) => log.feedback?.type && log.feedback.type.includes('slot'),
        );

        if (slotLogs.length) {
          for (const log of slotLogs) {
            const scheduledSlotId = log.feedback.data.schedule_slot_id;
            if (scheduledSlotId) {
              await scheduleSlotRepository.delete({
                id: scheduledSlotId,
              });
            }
          }
        }

        if (status === 'hired') {
          await developerEmploymentRepository.save({
            work_setup: candidate.job.work_setup,
            job_arrangement: candidate.job.job_arrangement,
            start_work_date: new Date(),
            developer: candidate.developer,
            job: candidate.job,
          });
        }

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
      user: UserEntity<ClientEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    message: string,
  ): Promise<PipelineCandidateNoteEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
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

  // async scheduleInterview(
  //   session: SessionEntity & {
  //     user: UserEntity<ClientEntity>;
  //   },
  //   candidateId: PipelineCandidateEntity['id'],
  //   interviewSchedule: {
  //     date: Date;
  //     time: string;
  //     timezone: string;
  //     method: 'phone' | 'video';
  //     link: string;
  //   },
  // ): Promise<void> {
  //   const client = session.user.entity;

  //   const candidate = await this.pipelineCandidateRepository.findOne({
  //     where: { id: candidateId },
  //     relations: {
  //       developer: {
  //         user: true,
  //         profile: true,
  //       },
  //       pipeline: true,
  //       job: true,
  //       logs: true,
  //     },
  //     order: {
  //       logs: {
  //         created_at: 'ASC',
  //       },
  //     },
  //   });

  //   if (!candidate) throw new BadRequestException('Candidate is required');

  //   await this.entityTransactionService.transaction<void>(
  //     async (entityManager) => {
  //       const {
  //         pipelineCandidateStatusRepository,
  //         // pipelineCandidateRepository,
  //       } = this.transactionalRepositories(entityManager);

  //       const scheduleData: any = {
  //         date: interviewSchedule.date,
  //         time: interviewSchedule.time,
  //         timezone: interviewSchedule.timezone,
  //         method: interviewSchedule.method,
  //         link: interviewSchedule.link,
  //       };

  //       const feedback: PipelineCandidateStatusEntity['feedback'] = {
  //         type: 'interview-schedule',
  //         data: scheduleData,
  //       };

  //       const lastLog = candidate.logs[candidate.logs.length - 1];
  //       if (
  //         lastLog.status === 'interview_scheduled' &&
  //         lastLog.feedback?.type === 'interview-schedule'
  //       ) {
  //         await pipelineCandidateStatusRepository.update(
  //           {
  //             id: lastLog.id,
  //           },
  //           {
  //             feedback,
  //           },
  //         );
  //       } else {
  //         await pipelineCandidateStatusRepository.save({
  //           candidate,
  //           owner: session.user,
  //           status: 'interview_scheduled',
  //           feedback,
  //           message: 'Interview scheduled',
  //         });
  //       }
  //     },
  //   );

  //   const developer = candidate.developer;

  //   const [hours, minutes] = interviewSchedule.time.split(':').map(Number);
  //   const startTime = setMinutes(
  //     setHours(new Date(), Number(hours)),
  //     Number(minutes),
  //   );
  //   const endTime = addMinutes(startTime, 30);

  //   const formattedDate = format(interviewSchedule.date, 'yyyyMMdd');
  //   const formattedTimeStart = `T${interviewSchedule.time.split(':').join('')}00`;
  //   const formattedTimeEnd = `T${format(endTime, 'HHmm')}00`;

  //   const qs = new URLSearchParams();
  //   qs.set('status', 'screening_scheduled');
  //   qs.set('candidate', candidate.id.toString());
  //   qs.set('job', candidate.job.id.toString());
  //   qs.set('schedule_time', interviewSchedule.time);
  //   qs.set('schedule_date', format(interviewSchedule.date, 'MM/dd/yyyy'));
  //   qs.set('event', `Interview - ${client.profile.company_name}`);
  //   qs.set(
  //     'dates',
  //     `${formattedDate}${formattedTimeStart}/${formattedDate}${formattedTimeEnd}`,
  //   );
  //   qs.set('ctz', interviewSchedule.timezone);
  //   if (interviewSchedule.method === 'video' && interviewSchedule.link) {
  //     qs.set('details', `Join the meeting at ${interviewSchedule.link}`);
  //   }

  //   const calendarLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/calendar?${qs.toString()}`;

  //   const methodInstructions = {
  //     phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This interview will be conducted via phone call.</p>
  //     <p style="font-size:14px;text-align:center;">Please check and provide your active phone number in this link below.</p>
  //     <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/msisdn/${candidate.job.id}?type=interview&caller=${client.profile.company_name}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Confirm Phone Number</button></a></div>
  //     `,
  //     video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This interview will be conducted via video call.</p>
  //     <p style="font-size:14px;text-align:center;">Please use this link to join the video call.</p>
  //     <div style="margin-top:20px; font-size:14px;text-align:center;">Video call link: <a style="color: #6E8F59; text-decoration: underline;" href="${interviewSchedule.link}" target="_blank">${interviewSchedule.link}</a></div>
  //     `,
  //   };

  //   const emailTemplate = {
  //     subject: `Interview scheduled with ${client.profile.company_name}`,
  //     to: developer.user.username,
  //     html: `
  //     <div style="text-align: left;">
  //       <span style="vertical-align: middle;">
  //         <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
  //       </span>
  //       <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
  //     </div>
  //     <p style="text-align:center;font-size:24px;font-weight:600;">You have an interview scheduled.</p>
  //     <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
  //     <div style="margin-top: 20px;">
  //       <p style="font-size:18px;">${client.profile.company_name} has scheduled an interview for you.</p>
  //       <p style="font-size:14px;font-weight:600;">Date: ${format(interviewSchedule.date, 'MMM d, yyyy')}</p>
  //       <p style="font-size:14px;font-weight:600;">Time: ${interviewSchedule.time} (${interviewSchedule.timezone})</p>
  //       ${methodInstructions[interviewSchedule.method]}
  //       <p style="font-size:16px;text-align:center;">Add this event to your calendar and make sure you are available at the scheduled time.</p>
  //       <div style="text-align:center;margin-top:20px;"><a href="${calendarLink}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Add to Calendar</button></a></div>
  //     </div>
  //     `,
  //   };

  //   const executeTime = new Date(Date.now() + 1000);
  //   schedule.scheduleJob(executeTime, async () => {
  //     try {
  //       await this.sendgridService.send(emailTemplate as MailDataRequired);
  //     } catch (err) {
  //       console.error(err.message);
  //     }
  //   });
  // }

  // async updateInterviewSchedule(
  //   session: SessionEntity & {
  //     user: UserEntity<ClientEntity>;
  //   },
  //   candidateId: PipelineCandidateEntity['id'],
  //   scheduleId: PipelineCandidateStatusEntity['id'],
  //   interviewSchedule: {
  //     date: Date;
  //     time: string;
  //     timezone: string;
  //     method: 'phone' | 'video';
  //     link: string;
  //   },
  // ): Promise<void> {
  //   const client = session.user.entity;

  //   const candidate = await this.pipelineCandidateRepository.findOne({
  //     where: {
  //       id: candidateId,
  //       pipeline: { jobs: { client: { id: client.id } } },
  //     },
  //     relations: {
  //       developer: {
  //         user: true,
  //       },
  //       job: true,
  //       logs: true,
  //     },
  //   });

  //   if (!candidate) throw new BadRequestException('Candidate is required');

  //   const scheduleData: any = {
  //     date: interviewSchedule.date,
  //     time: interviewSchedule.time,
  //     timezone: interviewSchedule.timezone,
  //     method: interviewSchedule.method,
  //     link: interviewSchedule.link,
  //   };

  //   const feedback: PipelineCandidateStatusEntity['feedback'] = {
  //     type: 'interview-schedule',
  //     data: scheduleData,
  //   };

  //   await this.pipelineCandidateStatusRepository.update(
  //     {
  //       id: scheduleId,
  //       candidate: {
  //         id: candidateId,
  //       },
  //       status: 'interview_scheduled',
  //     },
  //     {
  //       feedback,
  //     },
  //   );

  //   const developer = candidate.developer;

  //   const [hours, minutes] = interviewSchedule.time.split(':').map(Number);
  //   const startTime = setMinutes(
  //     setHours(new Date(), Number(hours)),
  //     Number(minutes),
  //   );
  //   const endTime = addMinutes(startTime, 30);

  //   const formattedDate = format(interviewSchedule.date, 'yyyyMMdd');
  //   const formattedTimeStart = `T${interviewSchedule.time.split(':').join('')}00`;
  //   const formattedTimeEnd = `T${format(endTime, 'HHmm')}00`;

  //   const qs = new URLSearchParams();
  //   qs.set('status', 'interview_scheduled');
  //   qs.set('candidate', candidate.id.toString());
  //   qs.set('job', candidate.job.id.toString());
  //   qs.set('schedule_time', interviewSchedule.time);
  //   qs.set('schedule_date', format(interviewSchedule.date, 'MM/dd/yyyy'));
  //   qs.set('event', `Interview - ${client.profile.company_name}`);
  //   qs.set(
  //     'dates',
  //     `${formattedDate}${formattedTimeStart}/${formattedDate}${formattedTimeEnd}`,
  //   );
  //   qs.set('ctz', interviewSchedule.timezone);
  //   if (interviewSchedule.method === 'video' && interviewSchedule.link) {
  //     qs.set('details', `Join the meeting at ${interviewSchedule.link}`);
  //   }

  //   const calendarLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/calendar?${qs.toString()}`;

  //   const methodInstructions = {
  //     phone: `<p style="font-size:14px;text-align:center;margin-top:20px;">This interview will be conducted via phone call.</p>
  //     <p style="font-size:14px;text-align:center;">Please check and provide your active phone number in this link below.</p>
  //     <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/msisdn/${candidate.job.id}?type=interview&caller=${client.profile.company_name}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Confirm Phone Number</button></a></div>
  //     `,
  //     video: `<p style="font-size:14px;text-align:center;margin-top:20px;">This interview will be conducted via video call.</p>
  //     <p style="font-size:14px;text-align:center;">Please use this link to join the video call.</p>
  //     <div style="margin-top:20px; font-size:14px;text-align:center;">Video call link: <a style="color: #6E8F59; text-decoration: underline;" href="${interviewSchedule.link}" target="_blank">${interviewSchedule.link}</a></div>
  //     `,
  //   };

  //   const emailTemplate = {
  //     subject: `Interview schedule updated by ${client.profile.company_name}`,
  //     to: developer.user.username,
  //     html: `
  //     <div style="text-align: left;">
  //       <span style="vertical-align: middle;">
  //         <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
  //       </span>
  //       <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
  //     </div>
  //     <p style="text-align:center;font-size:24px;font-weight:600;">You have an interview scheduled.</p>
  //     <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
  //     <div style="margin-top: 20px;">
  //       <p style="font-size:18px;text-align:center;">${client.profile.company_name} has updated the interview schedule for you.</p>
  //       <p style="font-size:14px;font-weight:600;text-align:center;">Date: ${format(interviewSchedule.date, 'MMM d, yyyy')}</p>
  //       <p style="font-size:14px;font-weight:600;text-align:center;">Time: ${interviewSchedule.time} (${interviewSchedule.timezone})</p>
  //       ${methodInstructions[interviewSchedule.method]}
  //       <p style="font-size:16px;text-align:center;">Add this event to your calendar and make sure you are available at the scheduled time.</p>
  //       <div style="text-align:center;margin-top:20px;"><a href="${calendarLink}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Add to Calendar</button></a></div>
  //     </div>
  //     `,
  //   };

  //   const executeTime = new Date(Date.now() + 1000);
  //   schedule.scheduleJob(executeTime, async () => {
  //     try {
  //       await this.sendgridService.send(emailTemplate as MailDataRequired);
  //     } catch (err) {
  //       console.error(err.message);
  //     }
  //   });
  // }

  async sendOnboardingEmail(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    message: {
      body: string;
      onBoardingLink: string;
    },
  ): Promise<void> {
    const client = session.user.entity;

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
          status: 'hired',
          message: 'Onboarding notification sent',
        });
      },
    );

    const clientCompany = job.client?.profile?.company_name;

    // const onBoardingLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/hiring/onboarding/${job.id}/${candidate.id}`;
    // const body = message.body.replace('[onBoardingLink]', onBoardingLink);

    const emailTemplate = {
      subject: `${client.profile.company_name} has hired you as a ${job.title}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">Congratulations! You have been hired ${
        job?.title ? `as a ${job?.title}` : ''
      } ${clientCompany ? `at ${clientCompany}` : ''}</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px; white-space: pre-wrap;">${message.body}</div>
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
      developerEmploymentRepository:
        this.developerEmploymentRepository.transactional(entityManager),
      scheduleSlotRepository:
        this.scheduleSlotRepository.transactional(entityManager),
    };
  }
}
