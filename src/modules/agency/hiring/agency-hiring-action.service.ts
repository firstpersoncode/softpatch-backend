import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { PipelineCandidateNoteFileEntity } from 'src/entities/pipeline/pipeline_candidate-note-files.entity';
import { ScheduleSlotEntity } from 'src/entities/schedule/schedule_slot.entity';
import { ResendService } from 'src/services/resend.service';

@Injectable()
export class AgencyHiringActionService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly resendService: ResendService,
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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );
        const pipelineCandidateNoteRepository = entityManager.getRepository(
          PipelineCandidateNoteEntity,
        );
        const scheduleSlotRepository =
          entityManager.getRepository(ScheduleSlotEntity);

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
        const pipelineCandidateNoteFileRepository = entityManager.getRepository(
          PipelineCandidateNoteFileEntity,
        );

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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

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
      html: {
        header: `You have a new opportunity from ${agency.profile.company_name}!`,
        body: `<div style="white-space: pre-wrap;">${body}</div>`,
        banner: 'hiring_opening.png',
      },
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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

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

    const emailTemplate = {
      subject: `${agency.profile.company_name} has shortlisted you for ${job.title}`,
      to: developer.user.username,
      html: {
        header: `You have been shortlisted ${
          job?.title ? `for ${job?.title}` : ''
        } ${clientCompany ? `at ${clientCompany}` : ''}`,
        body: `<div style="white-space: pre-wrap;">${message.body}</div>`,
        banner: 'hiring_shortlisted.png',
      },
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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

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
      html: {
        header: `You have been rejected ${
          job?.title ? `for ${job?.title}` : ''
        } ${clientCompany ? `at ${clientCompany}` : ''}`,
        body: `<div style="white-space: pre-wrap;">${body}</div>`,
        banner: 'hiring_rejected.png',
      },
    };

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
  }
}
