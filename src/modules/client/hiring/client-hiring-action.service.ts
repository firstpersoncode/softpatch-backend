import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

import { ClientEntity } from 'src/entities/client/client.entity';
import { DeveloperEmploymentEntity } from 'src/entities/developer/developer_employment.entity';
import { ScheduleSlotEntity } from 'src/entities/schedule/schedule_slot.entity';
import { ResendService } from 'src/services/resend.service';

@Injectable()
export class ClientHiringActionService {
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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );
        const pipelineCandidateNoteRepository = entityManager.getRepository(
          PipelineCandidateNoteEntity,
        );
        const developerEmploymentRepository = entityManager.getRepository(
          DeveloperEmploymentEntity,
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
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

        await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'hired',
          message: 'Onboarding notification sent',
          feedback: {},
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
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
  }
}
