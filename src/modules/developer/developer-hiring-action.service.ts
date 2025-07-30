import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { EntityManager, In } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { PipelineCandidateStatusRepository } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { DeveloperProfileRepository } from 'src/entities/developer/developer_profile.entity';
import { OrganizationTestEntity } from 'src/entities/organization/organization_test.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import * as schedule from 'node-schedule';
@Injectable()
export class DeveloperHiringActionService {
  constructor(
    private readonly clientJobRepository: ClientJobRepository,
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly agencyRepository: AgencyRepository,
    private readonly sendgridService: SendgridService,
  ) {}

  // actions
  async readReachedOutEmail(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    jobId: ClientJobEntity['id'],
  ): Promise<void> {
    // if (!candidateId) {
    //   const job = await this.clientJobRepository.findOne({
    //     where: { id: jobId },
    //   });

    //   if (!job) throw new BadRequestException('Job is required');

    //   const pipelines = await this.pipelineRepository.find({
    //     where: {
    //       jobs: {
    //         id: job.id,
    //       },
    //     },
    //   });

    //   if (pipelines.length) {
    //     await this.entityTransactionService.transaction<void>(
    //       async (entityManager) => {
    //         const { pipelineCandidateRepository } =
    //           this.transactionalRepositories(entityManager);

    //         for (const pipeline of pipelines) {
    //           await pipelineCandidateRepository.save({
    //             pipeline,
    //             developer: session.user.entity,
    //             job,
    //           });
    //         }
    //       },
    //     );
    //   }
    // }

    const reachedOut = await this.pipelineCandidateStatusRepository.findOne({
      where: {
        candidate: { id: candidateId },
        status: 'reached_out',
        // feedback: { type: 'job-read', data: { job: jobId } },
      },
      relations: {
        candidate: {
          logs: true,
        },
      },
      order: {
        candidate: {
          logs: {
            created_at: 'ASC',
          },
        },
      },
    });

    const lastRead =
      reachedOut?.feedback?.type === 'job-read' &&
      reachedOut.feedback.data?.job === jobId;

    if (lastRead) {
      throw new BadRequestException(
        'Candidate has already read the job description',
      );
    }

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, job: { id: jobId } },
      relations: {
        pipeline: {
          organization: true,
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const pipeline = candidate.pipeline;
    const organization = pipeline.organization;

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
          feedback: {
            type: 'job-read',
            data: {
              job: jobId,
              date: new Date(),
            },
          },
          message: 'Candidate has read and applied to the job',
        });

        if (candidate.logs.length > 1) {
          const STATUS_MESSAGES = {
            screening_scheduled: 'Change Candidate status to "Screening"',
            test_scheduled: 'Change Candidate status to "Skill Test"',
            shortlisted: 'Change Candidate status to "Shortlisted"',
            interview_scheduled:
              'Change Candidate status to "Client Interview"',
          };

          const lastLog = candidate.logs[candidate.logs.length - 1];
          if (
            !['candidate', 'reached_out', 'hired', 'rejected'].includes(
              lastLog.status,
            )
          ) {
            await pipelineCandidateStatusRepository.save({
              candidate,
              status: lastLog.status,
              message: STATUS_MESSAGES[lastLog.status],
            });
          }
        }

        // candidate.status = logStatus;
        // candidate.logs = [...candidate.logs, logStatus];

        // await pipelineCandidateRepository.save(candidate);
      },
    );

    const agencies = await this.agencyRepository.find({
      where: {
        organization: { id: organization.id },
        roles: { role: In(['admin', 'owner', 'pipeline']) },
      },
      relations: {
        user: true,
      },
    });

    const templates = [];
    for (const agency of agencies) {
      const emailTemplate = {
        subject: `Candidate ${session.user.username} has checked the job description`,
        to: agency.user.username,
        html: `
          <div style="text-align: left;">
            <span style="vertical-align: middle;">
              <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
            </span>
            <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
          </div>
          <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${session.user.username} has read your reach out notification and checked the job description!</p>
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
          <div style="margin-top: 20px;">
          <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to schedule an initial screening with the candidate.</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
          </div>
          `,
      };
      templates.push(emailTemplate);
    }

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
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
  }

  async saveScheduleToCalendar(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        logs: true,
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        const status = candidate.logs[candidate.logs.length - 1]?.status;

        await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: developer.user,
          message: 'Schedule saved to calendar',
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
          organization: true,
        },
        logs: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const currentPhonenumber =
      developer.profile.phonenumber ?? candidate.phonenumber;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateRepository,
          developerProfileRepository,
          pipelineCandidateStatusRepository,
        } = this.transactionalRepositories(entityManager);

        if (!currentPhonenumber || currentPhonenumber !== msisdn) {
          await developerProfileRepository.update(developer.profile.id, {
            phonenumber: msisdn,
          });

          await pipelineCandidateRepository.update(candidate.id, {
            phonenumber: msisdn,
          });
        }

        const status = candidate.logs[candidate.logs.length - 1]?.status;

        await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: developer.user,
          feedback: {
            type: 'msisdn-candidate',
            data: {
              phonenumber: msisdn,
              date: new Date(),
            },
          },
          message: 'Candidate has confirmed their phone number',
        });
      },
    );

    const pipeline = candidate.pipeline;
    const agencies = await this.agencyRepository.find({
      where: {
        organization: { id: pipeline.organization.id },
        roles: { role: In(['admin', 'owner', 'pipeline']) },
      },
      relations: {
        user: true,
      },
    });

    const templates = [];
    for (const agency of agencies) {
      const emailTemplate = {
        subject: `Candidate ${session.user.username} has confirmed their phone number`,
        to: agency.user.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${session.user.username}'s latest phone number is ${msisdn}</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
        </div>
        `,
      };

      templates.push(emailTemplate);
    }

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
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
  }

  // read test scheduled
  async readTestScheduledEmail(
    candidateId: PipelineCandidateEntity['id'],
    jobId: ClientJobEntity['id'],
  ): Promise<void> {
    const lastRead = await this.pipelineCandidateStatusRepository.findOne({
      where: {
        candidate: { id: candidateId },
        feedback: { type: 'test-schedule', data: { job: jobId } },
      },
    });

    if (lastRead) {
      throw new BadRequestException(
        'Candidate has already read the skill test',
      );
    }

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        pipeline: {
          organization: true,
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'test_scheduled',
          owner: developer.user,
          feedback: {
            type: 'test-schedule',
            data: { job: jobId, date: new Date() },
          },
          message: 'Candidate has checked the assigned skill test',
        });
      },
    );

    const pipeline = candidate.pipeline;

    const agencies = await this.agencyRepository.find({
      where: {
        organization: { id: pipeline.organization.id },
        roles: { role: In(['admin', 'owner', 'pipeline']) },
      },
      relations: {
        user: true,
      },
    });

    const templates = [];
    for (const agency of agencies) {
      const emailTemplate = {
        subject: `Candidate ${developer.user.username} has check the assigned skill test`,
        to: agency.user.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${developer.user.username} has check the assigned skill test</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
        <div style="margin-top: 20px;">
        <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to track the candidate's progress.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
        </div>
        `,
      };

      templates.push(emailTemplate);
    }

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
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
  }

  // submit test
  async submitTest(
    candidateId: PipelineCandidateEntity['id'],
    submission: {
      test_id: OrganizationTestEntity['id'];
      job_id: ClientJobEntity['id'];
      repo_link?: string;
      app_link?: string;
      note?: string;
    },
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        pipeline: {
          organization: true,
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateStatusRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'test_scheduled',
          owner: developer.user,
          feedback: {
            type: 'test-submitted',
            data: {
              test_id: Number(submission.test_id),
              job_id: Number(submission.job_id),
              repo_link: submission.repo_link,
              app_link: submission.app_link,
              note: submission.note,
            },
          },
          message: 'Candidate has submitted the skill test',
        });
      },
    );

    const pipeline = candidate.pipeline;

    const agencies = await this.agencyRepository.find({
      where: {
        organization: { id: pipeline.organization.id },
        roles: { role: In(['admin', 'owner', 'pipeline']) },
      },
      relations: {
        user: true,
      },
    });

    const templates = [];
    for (const agency of agencies) {
      const emailTemplate = {
        subject: `Candidate ${developer.user.username} has submitted the skill test`,
        to: agency.user.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">Candidate ${developer.user.username} has submitted the skill test</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
        <div style="margin-top: 20px;">
        <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to track the candidate's progress.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipelines/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
        </div>
        `,
      };

      templates.push(emailTemplate);
    }

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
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
