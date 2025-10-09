import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { In } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import * as schedule from 'node-schedule';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from 'src/entities/organization/organization_test.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { ResendService } from 'src/services/resend.service';
import { PipelineEntity } from 'src/entities/pipeline/pipeline.entity';
@Injectable()
export class DeveloperHiringActionService {
  constructor(
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly agencyRepository: AgencyRepository,
    private readonly resendService: ResendService,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly clientJobRepository: ClientJobRepository,
  ) {}

  // actions
  async readReachedOutEmail(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'] | string | null | undefined,
    jobId: ClientJobEntity['id'],
  ): Promise<void> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) throw new BadRequestException('Job is required');

    const templates = [];
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineRepository = entityManager.getRepository(PipelineEntity);
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

        const pipelines = await pipelineRepository.find({
          where: {
            jobs: { id: jobId },
            finished: false,
          },
          relations: {
            organization: true,
            candidates: true,
          },
        });

        if (!pipelines.length) {
          throw new BadRequestException('Pipeline not found for the job');
        }

        let candidate: PipelineCandidateEntity;

        for (const p of pipelines) {
          if (!candidateId || candidateId === 'NEW') {
            candidate = await pipelineCandidateRepository.save({
              developer: session.user.entity,
              job,
              pipeline: p,
              logs: [],
              notes: [],
            });
            p.candidates = [...p.candidates, candidate];
            await pipelineRepository.save(p);
          } else {
            const id: PipelineCandidateEntity['id'] = Number(candidateId);
            candidate = await pipelineCandidateRepository.findOne({
              where: { id, job: { id: job.id }, pipeline: { id: p.id } },
              relations: {
                logs: true,
              },
              order: {
                logs: {
                  created_at: 'ASC',
                },
              },
            });

            if (!candidate)
              throw new BadRequestException('Candidate is required');

            const lastLog = candidate.logs[candidate.logs.length - 1];
            const hasRead =
              lastLog.status === 'reached_out' &&
              lastLog.feedback?.type === 'job-read' &&
              lastLog.feedback?.data?.job === jobId;

            if (hasRead) {
              // throw new BadRequestException(
              //   'Candidate has already read the job description',
              // );
              continue;
            }
          }

          await pipelineCandidateStatusRepository.save({
            candidate,
            status: 'reached_out',
            owner: session.user,
            feedback: {
              type: 'job-read',
              data: {
                job: job.id,
                date: new Date(),
              },
            },
            message: 'Candidate has read and applied to the job',
          });

          const agencies = await this.agencyRepository.find({
            where: {
              organization: { id: p.organization.id },
              roles: { role: In(['leader', 'manager', 'recruiter']) },
            },
            relations: {
              user: true,
            },
          });

          for (const agency of agencies) {
            const emailTemplate = {
              subject: `Candidate ${session.user.username} has checked the job description`,
              to: agency.user.username,
              html: {
                header: `Candidate ${session.user.username} has read your reach out notification and checked the job description!`,
                body: `
          <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to schedule an initial screening with the candidate.</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipeline/${p.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
          `,
                // banner: 'hiring_reachedout.png',
              },
            };
            templates.push(emailTemplate);
          }
        }
      },
    );

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      for (const template of templates) {
        try {
          await this.resendService.send(template);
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
    testId: OrganizationTestEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    submission: {
      repo_link?: string;
      app_link?: string;
      file_link?: string;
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
      where: { id: testId },
    });

    if (!test) throw new BadRequestException('Test is required');

    const lastLog = candidate.logs[candidate.logs.length - 1];

    if (
      lastLog.status !== 'test_scheduled' ||
      !(lastLog.feedback?.type.includes('slot') && lastLog.feedback?.data) ||
      lastLog.feedback?.data?.testId !== Number(test.id)
    ) {
      throw new BadRequestException(
        'Candidate is not in test scheduled status',
      );
    }

    const developer = candidate.developer;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

        if (lastLog.feedback.type.includes('submitted')) {
          await pipelineCandidateStatusRepository.update(lastLog.id, {
            feedback: {
              ...lastLog.feedback,
              data: {
                ...lastLog.feedback.data,
                submission,
              },
            },
          });
        } else {
          await pipelineCandidateStatusRepository.save({
            candidate,
            status: 'test_scheduled',
            owner: developer.user,
            feedback: {
              type: 'test-schedule-slot-submitted',
              data: {
                ...lastLog.feedback.data,
                submission,
              },
            },
            message: 'Test Submitted',
          });
        }
      },
    );

    const pipeline = candidate.pipeline;

    const agencies = await this.agencyRepository.find({
      where: {
        organization: { id: pipeline.organization.id },
        roles: { role: In(['leader', 'manager', 'recruiter']) },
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
        html: {
          header: `Candidate ${developer.user.username} has submitted the skill test!`,
          body: `
          <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to track the candidate's progress.</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipeline/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
          `,
          // banner: 'hiring_submittedskilltest.png',
        },
      };

      templates.push(emailTemplate);
    }

    const executeTime = new Date(Date.now() + 1000);
    schedule.scheduleJob(executeTime, async () => {
      for (const template of templates) {
        try {
          await this.resendService.send(template);
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (err) {
          // throw new InternalServerErrorException(err.message);
          console.log(err.message);
          continue;
        }
      }
    });
  }

  async submitTestFiles(
    testId: OrganizationTestEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    files: Array<any>,
  ): Promise<string> {
    if (!files.length) throw new BadRequestException('Files are required');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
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
      where: { id: testId },
    });

    if (!test) throw new BadRequestException('Test is required');

    const lastLog = candidate.logs[candidate.logs.length - 1];

    if (
      lastLog.status !== 'test_scheduled' ||
      !(lastLog.feedback?.type.includes('slot') && lastLog.feedback?.data) ||
      lastLog.feedback?.data?.testId !== Number(test.id)
    ) {
      throw new BadRequestException(
        'Candidate is not in test scheduled status',
      );
    }

    const file = files[0];
    try {
      const fileLocation = await this.s3UploaderService.uploadFile(file);

      return fileLocation;
    } catch (err) {
      throw new BadRequestException('Failed to upload file');
    }
  }
}
