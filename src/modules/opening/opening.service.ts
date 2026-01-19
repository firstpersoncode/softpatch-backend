import { Injectable, NotFoundException } from '@nestjs/common';
import { OpeningRepository } from 'src/entities/opening/opening.entity';
import {
  OpeningCandidateEntity,
  OpeningCandidateRepository,
} from 'src/entities/opening/opening_candidate.entity';
import { OpeningCandidateNoteEntity } from 'src/entities/opening/opening_candidate_note.entity';
import { OpeningPipelineRepository } from 'src/entities/opening/opening_pipeline.entity';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { TalentProfileEntity } from 'src/entities/talent/talent_profile.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { JWTService } from 'src/services/jwt.service';
import { formatCurrencyAmount } from 'src/utils/helper';
import { IsNull } from 'typeorm';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { OpeningCandidateNoteFileEntity } from 'src/entities/opening/opening_candidate_note_file.entity';
import { TalentResumeEntity } from 'src/entities/talent/talent_resume.entity';
import { format } from 'date-fns';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';
import { CacheService } from 'src/services/cache.service';

export class OpeningFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;

  search?: string;
  frameworks?: string;
  work_setup?: string;
  job_arrangement?: string;
  location?: string;
}

export class ApplicationDto {
  pipeline_id: number;
  name: string;
  email: string;
  dob: string;
  phonenumber: string;
  country: string;
  notice_period_number: string;
  notice_period_label: string;
  expected_salary_min: string;
  expected_salary_max: string;
  coverLetter: string;
  resume: string;
}
@Injectable()
export class OpeningService {
  constructor(
    private readonly openingRepository: OpeningRepository,
    private readonly userRepository: UserRepository,
    private readonly openingPipelineRepository: OpeningPipelineRepository,
    private readonly openingPipelineCandidateRepository: OpeningCandidateRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
    private readonly s3UploaderService: S3UploaderService,
    private readonly rabbitMqService: RabbitMQService,
    private readonly cacheService: CacheService,
  ) {}

  async getOpenings(filters: OpeningFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const filterFrameworks = filters.frameworks;
    const filterWorkSetup = filters.work_setup;
    const filterJobArrangement = filters.job_arrangement;
    const filterLocation = filters.location;
    const filterSearch = filters.search;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const cacheKey = `openings:${page}:${limit}:${filterFrameworks || 'all'}:${filterWorkSetup || 'all'}:${filterJobArrangement || 'all'}:${filterLocation || 'all'}:${filterSearch || 'all'}:${today.toISOString()}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      const queryBuilder = this.openingRepository
        .createQueryBuilder('opening')
        .leftJoinAndSelect('opening.frameworks', 'frameworks')
        .leftJoinAndSelect('opening.optional_frameworks', 'optional_frameworks')
        .leftJoinAndSelect('opening.company', 'company')
        .leftJoinAndSelect('company.profile', 'company_profile')
        .leftJoinAndSelect('opening.pipelines', 'pipelines')
        .where('pipelines.id IS NOT NULL')
        .andWhere('pipelines.finished_at IS NULL')
        .andWhere('pipelines.start_date <= :today', { today })
        .andWhere(
          '(pipelines.end_date IS NULL OR pipelines.end_date > :today)',
          {
            today,
          },
        );

      if (filterFrameworks) {
        const frameworkIds = filterFrameworks.split(',').map(Number);
        queryBuilder
          .innerJoin(
            'opening.frameworks',
            'filterFrameworks',
            'filterFrameworks.id IN (:...frameworkIds)',
            { frameworkIds },
          )
          .orWhere((qb) => {
            const subQuery = qb
              .subQuery()
              .select('1')
              .from('openings_optional_frameworks_frameworks', 'oof')
              .where('oof.openingsId = opening.id')
              .andWhere('oof.frameworksId IN (:...frameworkIds)')
              .getQuery();
            return `EXISTS ${subQuery}`;
          });
      }

      if (filterWorkSetup) {
        queryBuilder.andWhere('opening.work_setup IN (:...work_setup)', {
          work_setup: filterWorkSetup.split(','),
        });
      }

      if (filterJobArrangement) {
        queryBuilder.andWhere(
          'opening.job_arrangement IN (:...job_arrangement)',
          {
            job_arrangement: filterJobArrangement.split(','),
          },
        );
      }

      if (filterLocation) {
        queryBuilder.andWhere('opening.location IN (:...location)', {
          location: filterLocation.split(','),
        });
      }

      if (filterSearch) {
        queryBuilder.andWhere(
          '(opening.title ILIKE :search OR company_profile.name ILIKE :search OR frameworks.name ILIKE :search OR optional_frameworks.name ILIKE :search)',
          {
            search: `%${filterSearch}%`,
          },
        );
      }

      queryBuilder
        .addOrderBy('pipelines.created_at', 'DESC')
        .addSelect((subQuery) => {
          return subQuery
            .select('op.start_date')
            .from('opening_pipelines', 'op')
            .where('op.openingId = opening.id')
            .limit(1);
        }, 'latest_start_date')
        .orderBy('latest_start_date', 'DESC');

      queryBuilder.skip((page - 1) * limit).take(limit);

      const { entities: openings } = await queryBuilder.getRawAndEntities();

      openings.forEach((opening) => {
        const currentPipeline = opening.pipelines.find(
          (pipeline) => !pipeline.finished_at,
        );
        opening.pipelines = currentPipeline ? [currentPipeline] : [];
      });

      return openings;
    });
  }

  async countOpenings(filters: OpeningFiltersDto) {
    const filterFrameworks = filters.frameworks;
    const filterWorkSetup = filters.work_setup;
    const filterJobArrangement = filters.job_arrangement;
    const filterLocation = filters.location;
    const filterSearch = filters.search;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const cacheKey = `openings_count:${filterFrameworks || 'all'}:${filterWorkSetup || 'all'}:${filterJobArrangement || 'all'}:${filterLocation || 'all'}:${filterSearch || 'all'}:${today.toISOString()}`;

    return this.cacheService.getOrSet<number>(cacheKey, async () => {
      const queryBuilder = this.openingRepository
        .createQueryBuilder('opening')
        .leftJoin('opening.company', 'company')
        .leftJoin('company.profile', 'company_profile')
        .leftJoin('opening.pipelines', 'pipelines')
        .where('pipelines.id IS NOT NULL')
        .andWhere('pipelines.finished_at IS NULL')
        .andWhere('pipelines.start_date <= :today', { today })
        .andWhere(
          '(pipelines.end_date IS NULL OR pipelines.end_date > :today)',
          {
            today,
          },
        );

      if (filterFrameworks) {
        const frameworkIds = filterFrameworks.split(',').map(Number);
        queryBuilder
          .innerJoin(
            'opening.frameworks',
            'filterFrameworks',
            'filterFrameworks.id IN (:...frameworkIds)',
            { frameworkIds },
          )
          .orWhere((qb) => {
            const subQuery = qb
              .subQuery()
              .select('1')
              .from('openings_optional_frameworks_frameworks', 'oof')
              .where('oof.openingsId = opening.id')
              .andWhere('oof.frameworksId IN (:...frameworkIds)')
              .getQuery();
            return `EXISTS ${subQuery}`;
          });
      }

      if (filterWorkSetup) {
        queryBuilder.andWhere('opening.work_setup IN (:...work_setup)', {
          work_setup: filterWorkSetup.split(','),
        });
      }

      if (filterJobArrangement) {
        queryBuilder.andWhere(
          'opening.job_arrangement IN (:...job_arrangement)',
          {
            job_arrangement: filterJobArrangement.split(','),
          },
        );
      }

      if (filterLocation) {
        queryBuilder.andWhere('opening.location IN (:...location)', {
          location: filterLocation.split(','),
        });
      }

      if (filterSearch) {
        queryBuilder.andWhere(
          '(opening.title ILIKE :search OR company_profile.name ILIKE :search OR frameworks.name ILIKE :search OR optional_frameworks.name ILIKE :search)',
          {
            search: `%${filterSearch}%`,
          },
        );
      }

      const count = await queryBuilder.getCount();

      return count;
    });
  }

  async getOpeningBySlug(slug: string) {
    const opening = await this.openingRepository.findOne({
      where: { slug, pipelines: { finished_at: IsNull() } },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        pipelines: {
          candidates: {
            talent: true,
          },
        },
        labels: true,
        company: {
          profile: true,
        },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const currentPipeline = opening.pipelines.find(
      (pipeline) => !pipeline.finished_at,
    );

    return { ...opening, pipelines: currentPipeline ? [currentPipeline] : [] };
  }

  async applyToOpening(application: ApplicationDto) {
    let user = await this.userRepository.findOne({
      where: { email: application.email },
    });

    const pipeline = await this.openingPipelineRepository.findOne({
      where: { id: application.pipeline_id, finished_at: IsNull() },
      relations: {
        opening: {
          company: { profile: true },
          agency: { profile: true },
        },
        candidates: {
          talent: true,
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found.');
    }

    return this.entityTransactionService.transaction(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);
      const talentRepository = entityManager.getRepository(TalentEntity);
      const talentProfileRepository =
        entityManager.getRepository(TalentProfileEntity);
      const openingPipelineCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const openingPipelineCandidateNoteRepository =
        entityManager.getRepository(OpeningCandidateNoteEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      let talent: TalentEntity;
      if (!user) {
        user = await userRepository.save({
          email: application.email,
          phonenumber: application.phonenumber,
          entity_role: 'talent',
        });
        talent = await talentRepository.save({
          user,
        });
        await talentProfileRepository.save({
          talent,
          name: application.name,
          dob: new Date(application.dob),
          country: application.country,
        });
      } else {
        await userRepository.update(
          {
            id: user.id,
          },
          {
            phonenumber: application.phonenumber,
          },
        );

        talent = await talentRepository.findOne({
          where: { user: { id: user.id } },
        });

        await talentProfileRepository.update(
          {
            talent: { id: talent.id },
          },
          {
            name: application.name,
            dob: new Date(application.dob),
            country: application.country,
          },
        );
      }

      const existingCandidate = pipeline.candidates.find(
        (candidate) => candidate.talent.id === talent.id,
      );

      if (existingCandidate && existingCandidate.status !== 'rejected') {
        throw new Error('Already applied to this opening.');
      }

      let candidate = existingCandidate;

      if (candidate) {
        // re-apply: reset status to pending
        await openingPipelineCandidateRepository.update(
          { id: candidate.id },
          { status: 'pending', self_apply: true },
        );
      } else {
        candidate = await openingPipelineCandidateRepository.save({
          pipeline,
          talent,
          self_apply: true,
        });
      }

      // create initial log
      await openingPipelineCandidateNoteRepository.save({
        type: 'log',
        candidate,
        data: {
          status: 'pending',
          message: 'Application submitted.',
        },
        owner: user,
      });

      const applicationDetails = `
Application Details

- Notice Period: ${application.notice_period_number} ${application.notice_period_label}
- Expected Salary: ${pipeline.opening.salary_currency} ${formatCurrencyAmount(application.expected_salary_min)}${application.expected_salary_max ? ` - ${formatCurrencyAmount(application.expected_salary_max)}` : ''}

${
  application.resume
    ? `
- Resume: Attached
`
    : ''
}

${
  application.coverLetter
    ? `
- Cover Letter:
${application.coverLetter}

`
    : ''
}
          `;

      const candidateNote = await openingPipelineCandidateNoteRepository.save({
        candidate,
        owner: user,
        data: {
          message: applicationDetails,
        },
      });

      if (application.resume === 'CURRENT_RESUME') {
        const talentResumeRepository =
          entityManager.getRepository(TalentResumeEntity);
        const openingPipelineCandidateNoteFileRepository =
          entityManager.getRepository(OpeningCandidateNoteFileEntity);
        const resume = await talentResumeRepository.findOne({
          where: { talent: { id: talent.id } },
          order: { created_at: 'DESC' },
        });

        await openingPipelineCandidateNoteFileRepository.save({
          name: resume.name,
          location: resume.location,
          note: candidateNote,
        });
      }

      const maxAge = 60 * 60 * 24 * 30;
      const now = new Date();

      // in case there are any existing session tokens, delete them
      await tokenRepository.delete({ user: { id: user.id }, key: 'session' });

      const _token = await tokenRepository.save({
        user,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );

      try {
        const recruiterRepository =
          entityManager.getRepository(RecruiterEntity);

        const recruiters = await recruiterRepository.find({
          where: {
            agencies: { id: pipeline.opening.agency.id },
          },
          relations: {
            user: true,
          },
        });

        const recruiterEmails = recruiters
          .map((r) => r.user.email)
          .filter(Boolean);

        await this.rabbitMqService.connect();

        await this.rabbitMqService.publish('email.send', {
          subject: `Application Received for ${pipeline.opening.title}`,
          to: user.email,
          cc: [pipeline.opening.company.profile.email],
          bcc: recruiterEmails,
          html: {
            body: `
              <p>Dear ${talent.profile?.name || user.email},</p>
              <p>Thank you for applying to the position of <strong>${pipeline.opening.title}</strong> at <strong>${pipeline.opening.company.profile.name}</strong>.</p>
              <p>We have received your application and our recruitment team will review it shortly. You can expect to hear back from us within the next few weeks.</p>
              <p>Best regards,<br/>The ${pipeline.opening.agency.profile.name} Team</p>
            `,
          },
        });
      } catch (err) {
        console.error(err);
      }

      return {
        token,
        maxAge,
        candidate: candidate.id,
      };
    });
  }

  async uploadApplicationResumeFile(
    session: TokenEntity,
    resume: any,
    candidateId: number,
  ) {
    const candidate = await this.openingPipelineCandidateRepository.findOne({
      where: {
        id: candidateId,
        talent: { user: { id: session.user.id } },
      },
      relations: {
        notes: true,
        talent: { profile: true },
      },
      order: {
        notes: {
          created_at: 'DESC',
        },
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const latestNote = candidate.notes.filter((n) => n.type === 'note')?.[0];

    if (!latestNote) {
      throw new NotFoundException('Candidate note not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const candidateNoteFileRepository = entityManager.getRepository(
        OpeningCandidateNoteFileEntity,
      );

      const filename = `${format(new Date(), 'dd-MMM-yyyy')}_${candidate.talent?.profile?.name?.split(' ').join('_') || session.user.email.split('@')[0].replace(/\./g, '_')}_Resume`;
      resume.originalname = filename;

      try {
        const fileLocation = await this.s3UploaderService.uploadFile(resume);

        await candidateNoteFileRepository.save({
          name: resume.originalname,
          location: fileLocation,
          note: latestNote,
        });
      } catch (err) {
        console.error(err);
      }
    });
  }
}
