import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { ILike, In } from 'typeorm';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import { AgencyHiringService } from 'src/modules/agency/hiring/agency-hiring.service';
import { ResendService } from 'src/services/resend.service';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import * as schedule from 'node-schedule';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { PipelineCandidateNoteFileEntity } from 'src/entities/pipeline/pipeline_candidate-note-files.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { format } from 'date-fns';

@Injectable()
export class DeveloperJobService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly agencyHiringService: AgencyHiringService,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly agencyRepository: AgencyRepository,
    private readonly resendService: ResendService,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async fetchJobs(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: {
      page: number;
      limit: number;
      frameworks?: string;
      search?: string;
      sortBy?: 'score' | 'updated_at';
    },
  ): Promise<ClientJobEntity[]> {
    // Get developer from session with all framework relations
    const developer = session.user.entity;

    const setting = developer.setting;

    const pipelines = await this.pipelineRepository.find({
      where: {
        finished: false,
        ...(setting && Object.keys(setting).length
          ? {
              jobs: {
                ...(setting.work_setups?.length
                  ? {
                      work_setup: In(setting.work_setups),
                    }
                  : {}),
                ...(setting.job_arrangements?.length
                  ? {
                      job_arrangement: In(setting.job_arrangements),
                    }
                  : {}),
                ...(setting.timezones?.length
                  ? {
                      timezone: In(setting.timezones),
                    }
                  : {}),
                ...(setting.locations?.length
                  ? {
                      location: In(setting.locations),
                    }
                  : {}),
              },
            }
          : {}),
      },
      relations: {
        jobs: true,
      },
    });

    if (!pipelines.length) {
      return [];
    }

    const jobs = pipelines.map((pipeline) => pipeline.jobs).flat();
    const jobIds = jobs.map((job) => job.id);

    let filterFrameworks = [];
    // console.log(filters.frameworks);
    if (filters.frameworks) {
      filterFrameworks = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));
    }

    const where: any = {
      id: In(jobIds),
      ...(filterFrameworks.length
        ? {
            frameworks: { id: In(filterFrameworks) },
          }
        : {}),
    };

    const wheres = [];

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        client: {
          profile: {
            company_name: ILike(`%${filters.search}%`),
          },
        },
      });
    }

    const skip = (Number(filters.page) - 1) * Number(filters.limit);
    const take = Number(filters.limit);

    // Query all jobs directly from database
    const allJobs = (await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: {
          profile: true,
        },
      },
      skip,
      take,
    })) as (ClientJobEntity & { score: number })[];

    if (!allJobs.length) {
      return [];
    }

    for (const job of allJobs) {
      job.score = await this.agencyHiringService.calculateScore(developer, job);
    }

    // Filter and score jobs based on framework matching
    return (
      allJobs
        // .filter(({ score }) => score > 0) // Only return jobs with matching frameworks
        .sort((a, b) =>
          filters.sortBy === 'score'
            ? b.score - a.score
            : new Date(b.updated_at || b.created_at).getTime() -
              new Date(a.updated_at || a.created_at).getTime(),
        )
    );
  }

  async countJobs(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: {
      frameworks?: string;
      search?: string;
    },
  ): Promise<number> {
    const developer = session.user.entity;
    const setting = developer.setting;

    const pipelines = await this.pipelineRepository.find({
      where: {
        finished: false,
        ...(setting && Object.keys(setting).length
          ? {
              jobs: {
                ...(setting.work_setups?.length
                  ? {
                      work_setup: In(setting.work_setups),
                    }
                  : {}),
                ...(setting.job_arrangements?.length
                  ? {
                      job_arrangement: In(setting.job_arrangements),
                    }
                  : {}),
                ...(setting.timezones?.length
                  ? {
                      timezone: In(setting.timezones),
                    }
                  : {}),
                ...(setting.locations?.length
                  ? {
                      location: In(setting.locations),
                    }
                  : {}),
              },
            }
          : {}),
      },
      relations: {
        jobs: true,
      },
    });

    const jobIds = pipelines
      .map((pipeline) => pipeline.jobs)
      .flat()
      .map((job) => job.id);

    let filterFrameworks = [];
    if (filters.frameworks) {
      filterFrameworks = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));
    }

    const where: any = {
      id: In(jobIds),
      ...(filterFrameworks.length
        ? {
            frameworks: { id: In(filterFrameworks) },
          }
        : {}),
    };

    const wheres = [];

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        client: {
          profile: {
            company_name: ILike(`%${filters.search}%`),
          },
        },
      });
    }

    const allJobs = await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: {
          profile: true,
        },
      },
    });

    return allJobs.length;
  }

  async fetchJob(jobId: any): Promise<ClientJobEntity> {
    const field = isNaN(jobId) ? 'slug' : 'id';
    const job = await this.clientJobRepository.findOne({
      where: { [field]: jobId },
      relations: {
        client: {
          profile: true,
        },
        frameworks: true,
        optional_frameworks: true,
        files: true,
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }

  async fetchJobPublic(jobId: any): Promise<ClientJobEntity> {
    const field = isNaN(jobId) ? 'slug' : 'id';
    const job = await this.clientJobRepository.findOne({
      where: { [field]: jobId },
      relations: {
        frameworks: true,
        optional_frameworks: true,
      },
      select: {
        id: true,
        job_arrangement: true,
        location: true,
        timezone: true,
        title: true,
        work_setup: true,
        years_of_experience: true,
        description: true,
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }

  async applyToJob(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    jobId: ClientJobEntity['id'],
    application: {
      name: string;
      phonenumber: string;
      dob: string;
      country: string;
      resumeFileName: string;
      coverLetter?: string;

      notice_period_number: string;
      notice_period_label: string;
      expected_salary_min: string;
      expected_salary_max: string;
    },
  ): Promise<PipelineCandidateNoteEntity['id'][]> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
      relations: {
        client: {
          profile: true,
        },
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    const pipelines = await this.pipelineRepository.find({
      where: {
        jobs: { id: jobId },
        finished: false,
      },
      relations: {
        organization: true,
        candidates: {
          developer: true,
          logs: true,
        },
      },
      order: {
        candidates: {
          logs: {
            created_at: 'ASC',
          },
        },
      },
    });

    if (!pipelines.length) {
      throw new BadRequestException('Pipeline not found for the job');
    }

    const userProfile = session.user.entity.profile;
    if (!userProfile) {
      throw new BadRequestException('Developer profile is required');
    }

    const resumeNoteIds = [];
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
        const pipelineCandidateNoteRepository = entityManager.getRepository(
          PipelineCandidateNoteEntity,
        );
        const developerProfileRepository = entityManager.getRepository(
          DeveloperProfileEntity,
        );
        await developerProfileRepository.update(
          { id: userProfile.id },
          {
            name: application.name,
            phonenumber: application.phonenumber,
            dob: new Date(application.dob),
            country: application.country,
            updated_at: new Date(),
          },
        );

        const candidateLog: any = {
          status: 'candidate',
          owner: session.user,
          feedback: {
            type: 'job-read',
            data: {
              job: job.id,
              date: new Date(),
            },
          },
          message: 'Candidate has read and applied to the job',
        };

        for (const p of pipelines) {
          let candidate = p.candidates.find(
            (c) => c.developer.id === session.user.entity.id,
          );
          if (!candidate) {
            candidate = await pipelineCandidateRepository.save({
              developer: session.user.entity,
              job,
              pipeline: p,
            });
            p.candidates = [...p.candidates, candidate];
            await pipelineRepository.save(p);
            candidate.logs = [];
          }
          const lastLog = candidate.logs[candidate.logs.length - 1];
          if (!lastLog) {
            await pipelineCandidateStatusRepository.save({
              candidate,
              ...candidateLog,
            });
          } else {
            await pipelineCandidateStatusRepository.update(
              {
                id: lastLog.id,
              },
              {
                feedback: {
                  ...lastLog.feedback,
                  data: {
                    ...lastLog.feedback?.data,
                    ...candidateLog.feedback.data,
                  },
                },
                message: candidateLog.message,
              },
            );
          }

          let candidateApplicationMessage = `Application details\n\n`;
          if (
            application.notice_period_number &&
            application.notice_period_label
          ) {
            candidateApplicationMessage += `\n- Notice Period: ${application.notice_period_number} ${application.notice_period_label}.`;
          }

          if (application.expected_salary_min) {
            candidateApplicationMessage += `\n- Expected Salary Min: ${new Intl.NumberFormat(
              'en-US',
              {
                maximumFractionDigits: 2,
                style: 'currency',
                currency: job.salary_currency || 'USD',
              },
            ).format(Number(application.expected_salary_min))}.`;
          }

          if (application.expected_salary_max) {
            candidateApplicationMessage += `\n- Expected Salary Max: ${new Intl.NumberFormat(
              'en-US',
              {
                maximumFractionDigits: 2,
                style: 'currency',
                currency: job.salary_currency || 'USD',
              },
            ).format(Number(application.expected_salary_max))}.`;
          }

          if (application.coverLetter)
            candidateApplicationMessage += `\n\n- Cover Letter:\n[BEGIN COVER LETTER]\n${application.coverLetter}\n[END COVER LETTER]`;

          if (application.resumeFileName) {
            const fileExtension = application.resumeFileName.split('.').pop();
            const now = new Date();
            const fileName = `${format(now, 'dd-MMM-yyyy')}_${job.client.profile.company_name.replaceAll(' ', '-').toUpperCase()}_${job.title.replaceAll(' ', '-').toUpperCase()}_${session.user.entity.profile.name.replaceAll(' ', '-')}_Resume.${fileExtension}`;

            candidateApplicationMessage += `\n\n- Resume: ${fileName}`;
          }

          const applicationNote = await pipelineCandidateNoteRepository.save({
            candidate,
            owner: session.user,
            message: candidateApplicationMessage,
          });

          resumeNoteIds.push(applicationNote.id);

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
              subject: `Candidate ${session.user.username} has checked and applied to ${job.title}`,
              to: agency.user.username,
              html: {
                header: `Candidate ${session.user.username} has checked and applied to ${job.title}!`,
                body: `
            <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active ${p.name} to see the candidate.</p>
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
      try {
        await this.resendService.send({
          subject: `You have successfully applied to ${job.title}`,
          to: session.user.username,
          html: {
            header: `You have successfully applied to ${job.title}!`,
            body: `
        <p style="text-align:center;font-size:18px;font-weight:600;">We have received your application for ${job.title}.</p>
        <p style="font-size:16px;">Thank you for your interest in this position. We will review your application and get back to you as soon as possible.</p>
        <p style="font-size:16px;">In the meantime, feel free to explore more job opportunities on our platform.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/jobs" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">View Opportunities</button></a></div>
        `,
            // banner: 'hiring_applied.png',
          },
        });
      } catch (err) {
        console.log(err.message);
      }

      for (const template of templates) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          await this.resendService.send(template);
        } catch (err) {
          // throw new InternalServerErrorException(err.message);
          console.log(err.message);
          continue;
        }
      }
    });

    return resumeNoteIds;
  }

  async uploadResumeFile(
    jobId: ClientJobEntity['id'],
    noteIds: number[],
    file: any,
  ): Promise<void> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
      relations: {
        client: {
          profile: true,
        },
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    const notes = await this.pipelineCandidateNoteRepository.find({
      where: { id: In(noteIds), candidate: { job: { id: job.id } } },
      relations: {
        candidate: {
          job: true,
          developer: {
            profile: true,
          },
        },
      },
    });

    if (!notes.length) throw new BadRequestException('Notes are required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineCandidateNoteFileRepository = entityManager.getRepository(
          PipelineCandidateNoteFileEntity,
        );

        if (notes.length) {
          for (const note of notes) {
            try {
              const fileExtension = file.originalname.split('.').pop();
              const now = new Date();
              const fileName = `${format(now, 'dd-MMM-yyyy')}_${job.client.profile.company_name.replaceAll(' ', '-').toUpperCase()}_${job.title.replaceAll(' ', '-').toUpperCase()}_${note.candidate.developer.profile.name.replaceAll(' ', '-')}_Resume.${fileExtension}`;
              file.originalname = fileName;
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await pipelineCandidateNoteFileRepository.save({
                name: fileName,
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
}
