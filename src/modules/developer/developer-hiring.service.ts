import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
// import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import { And, EntityManager, ILike, In, IsNull, MoreThan, Not } from 'typeorm';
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
import { DeveloperProfileRepository } from 'src/entities/developer/developer_profile.entity';

@Injectable()
export class DeveloperHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly pipelineCandidateNoteFileRepository: PipelineCandidateNoteFileRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly developerRepository: DeveloperRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  // actions
  async readReachedOutEmail(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        pipeline: {
          agency: {
            user: true,
          },
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    if (!developer) throw new BadRequestException('Developer is required');

    const pipeline = candidate.pipeline;

    if (!pipeline) throw new BadRequestException('Pipeline is required');

    const emailTemplate = {
      subject: `Candidate ${candidate.developer.user.username} has checked the job description`,
      to: pipeline.agency.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${developer.user.username} has read your reach out notification and checked the job description!</p>
      <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
      <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to schedule an initial screening with the candidate.</p>
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          // pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'reached_out',
          owner: developer.user,
          message: 'Candidate has checked the job description',
        });

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];

        // await pipelineCandidateRepository.save(candidate);
      },
    );
  }

  async confirmPhoneNumber(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    msisdn: string,
  ): Promise<void> {
    const developer = session.user.entity;
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        pipeline: {
          agency: {
            user: true,
          },
        },
        logs: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const pipeline = candidate.pipeline;

    if (!pipeline) throw new BadRequestException('Pipeline is required');

    const emailTemplate = {
      subject: `Candidate ${developer.user.username} has confirmed their phone number`,
      to: pipeline.agency.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${developer.user.username}'s latest phone number is ${msisdn}</p>
      <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }

    const currentPhonenumber =
      developer.profile.phonenumber ?? candidate.phonenumber;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateRepository,
          developerProfileRepository,
          pipelineCandidateStatusRepository,
        } = this.transactionalRepositories(entityManager);

        if (currentPhonenumber !== msisdn) {
          await developerProfileRepository.update(developer.profile.id, {
            phonenumber: msisdn,
          });
        }

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'screening_scheduled',
          owner: developer.user,
          feedback: {
            type: 'screening-msisdn-candidate',
            phonenumber: msisdn,
          },
          message: 'Candidate has confirmed their phone number',
        });

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];
        // candidate.phonenumber = msisdn;

        await pipelineCandidateRepository.update(candidate.id, {
          phonenumber: msisdn,
        });
      },
    );
  }

  async readShortlistedEmail(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        pipeline: {
          agency: {
            user: true,
          },
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    if (!developer) throw new BadRequestException('Developer is required');

    const pipeline = candidate.pipeline;

    const emailTemplate = {
      subject: `Candidate ${developer.user.username} has read the shortlisted notification`,
      to: pipeline.agency.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${developer.user.username} has read the shortlisted notification</p>
      <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
      <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to track the candidate's progress.</p>
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'shortlisted',
          owner: developer.user,
          message: 'Candidate has read the shortlisted notification',
        });
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      developerProfileRepository:
        this.developerProfileRepository.transactional(entityManager),
      //   pipelineRepository: this.pipelineRepository.transactional(entityManager),
      pipelineCandidateRepository:
        this.pipelineCandidateRepository.transactional(entityManager),
      pipelineCandidateStatusRepository:
        this.pipelineCandidateStatusRepository.transactional(entityManager),
      //   pipelineCandidateNoteRepository:
      //     this.pipelineCandidateNoteRepository.transactional(entityManager),
      //   pipelineCandidateNoteFileRepository:
      //     this.pipelineCandidateNoteFileRepository.transactional(entityManager),
      //   clientJobRepository:
      //     this.clientJobRepository.transactional(entityManager),
    };
  }
}
