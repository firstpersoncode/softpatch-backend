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
import { ScheduleSlotRepository } from 'src/entities/schedule/schedule_slot.entity';
import { ResendService } from 'src/services/resend.service';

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
    private readonly resendService: ResendService,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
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
      candidate: 'Listed as candidate',
      reached_out: 'Moved to reaching out stage',
      screening_scheduled: 'Moved to screening stage',
      test_scheduled: 'Moved to testing stage',
      shortlisted: 'Shortlisted',
      interview_scheduled: 'Moved to interview stage',
      hired: 'Hired',
      rejected: 'Rejected',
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
      relations: {
        logs: true,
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
          scheduleSlotRepository,
        } = this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: session.user,
          message: STATUS_MESSAGES[status],
          feedback: {},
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
          feedback: {
            type: 'job-unread',
            data: {
              job: candidate.job.id,
              date: new Date(),
            },
          },
        });

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];

        // await pipelineCandidateRepository.save(candidate);
      },
    );

    const developer = candidate.developer;
    const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/jobs/${candidate.job.id}?candidate=${candidate.id}`;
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

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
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
          feedback: {},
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

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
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
          feedback: {},
        });
      },
    );

    const clientCompany = job.client?.profile?.company_name;

    const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}/jobs`;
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

    try {
      await this.resendService.send(emailTemplate);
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
      scheduleSlotRepository:
        this.scheduleSlotRepository.transactional(entityManager),
    };
  }
}
