import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import {
  AssessmentEntity,
  AssessmentRepository,
} from 'src/entities/assessment/assessment.entity';
import { AssessmentFileEntity } from 'src/entities/assessment/assessment_file.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';
import { GithubService } from 'src/services/github.service';
import { randomUUID } from 'crypto';

export class AssessmentDto {
  id?: number;
  title: string;
  prerequisites: string;
  description: string;
  level: string;
  min_score?: number;
  frameworks: any[];
  labels?: AgencyLabelEntity[];
  should_update_file?: boolean;
}

export class AssessmentFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;

  search?: string;
  frameworks?: string;
  labels?: string;
}

@Injectable()
export class RecruiterAssessmentService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly recruiterAssessmentRepository: AssessmentRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly githubService: GithubService,
  ) {}

  async getAssessments(session: TokenEntity, filters: AssessmentFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return [];

    const queryBuilder = this.recruiterAssessmentRepository
      .createQueryBuilder('assessment')
      .leftJoinAndSelect('assessment.labels', 'labels')
      .leftJoinAndSelect('assessment.frameworks', 'frameworks')
      .where('assessment.type = :type', { type: 'agency-assessment' })
      .andWhere('assessment.agencyId = :agencyId', {
        agencyId: selectedAgency.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('assessment.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks.split(',').map(Number);
      queryBuilder
        .innerJoin('assessment.frameworks', 'filterFrameworks')
        .andWhere('filterFrameworks.id IN (:...frameworkIds)', {
          frameworkIds: frameworks,
        });
    }

    if (filters.search) {
      queryBuilder.andWhere('assessment.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    queryBuilder
      .orderBy(`assessment.${sortBy}`, sort.toUpperCase() as 'ASC' | 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const assessments = await queryBuilder.getMany();

    const assessmentsWithRepo = [];
    for (const assessment of assessments) {
      const repository = await this.githubService.getAssessmentRepo(
        selectedAgency,
        assessment.uid,
      );
      assessmentsWithRepo.push({ ...assessment, repository });
    }

    return assessmentsWithRepo;
  }

  async countAssessments(session: TokenEntity, filters: AssessmentFiltersDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return 0;

    const queryBuilder = this.recruiterAssessmentRepository
      .createQueryBuilder('assessment')
      .where('assessment.type = :type', { type: 'agency-assessment' })
      .andWhere('assessment.agencyId = :agencyId', {
        agencyId: selectedAgency.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('assessment.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks.split(',').map(Number);
      queryBuilder
        .innerJoin('assessment.frameworks', 'filterFrameworks')
        .andWhere('filterFrameworks.id IN (:...frameworkIds)', {
          frameworkIds: frameworks,
        });
    }

    if (filters.search) {
      queryBuilder.andWhere('assessment.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    const count = await queryBuilder.getCount();

    return count;
  }

  async getAssessmentById(session: TokenEntity, assessmentId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return null;

    const assessment = await this.recruiterAssessmentRepository.findOne({
      where: {
        id: assessmentId,
        agency: { id: selectedAgency.id },
      },
      relations: {
        labels: true,
        files: true,
        frameworks: true,
      },
    });

    if (!assessment) {
      throw new NotFoundException('Assessment not found.');
    }

    const repository = await this.githubService.getAssessmentRepo(
      selectedAgency,
      assessment.uid,
    );

    return { ...assessment, repository };
  }

  async createAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    // const isOwner = (selectedAgency as any).member.role === 'owner';

    // if (!isOwner) {
    //   throw new NotFoundException('You do not have permission.');
    // }

    return this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentRepository =
        entityManager.getRepository(AssessmentEntity);
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        assessmentData.labels?.filter((l) => l.id) ?? [];

      let newLabels = assessmentData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      const uid = randomUUID()
        .toString()
        .split('-')
        .sort(() => Math.random() - 0.5)
        .join('')
        .slice(0, 8);

      const newAssessment = await recruiterAssessmentRepository.save({
        title: assessmentData.title,
        uid,
        prerequisites: assessmentData.prerequisites,
        description: assessmentData.description,
        level: assessmentData.level,
        min_score: assessmentData.min_score,
        frameworks: assessmentData.frameworks,
        type: 'agency-assessment',
        agency: selectedAgency,
        labels,
      });

      // TODO: move to queue
      await this.githubService.getAssessmentRepo(
        selectedAgency,
        newAssessment.uid,
      );

      return newAssessment;
    });
  }

  async updateAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    // const isOwner = (selectedAgency as any).member.role === 'owner';

    // if (!isOwner) {
    //   throw new NotFoundException('You do not have permission.');
    // }

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentData.id,
          agency: { id: selectedAgency.id },
        },
      },
    );

    if (!existingAssessment) {
      throw new NotFoundException('Assessment not found.');
    }

    return this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentRepository =
        entityManager.getRepository(AssessmentEntity);
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        assessmentData.labels?.filter((l) => l.id) ?? [];

      let newLabels = assessmentData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      if (assessmentData.should_update_file) {
        const recruiterAssessmentFileRepository =
          entityManager.getRepository(AssessmentFileEntity);

        await recruiterAssessmentFileRepository.delete({
          assessment: { id: existingAssessment.id },
        });
      }

      const updatedAssessment = await recruiterAssessmentRepository.save({
        id: existingAssessment.id,
        title: assessmentData.title,
        prerequisites: assessmentData.prerequisites,
        description: assessmentData.description,
        level: assessmentData.level,
        min_score: assessmentData.min_score,
        frameworks: assessmentData.frameworks,
        type: 'agency-assessment',
        labels,
        agency: selectedAgency,
      });

      return updatedAssessment;
    });
  }

  async deleteAssessment(session: TokenEntity, assessmentId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new NotFoundException('You do not have permission.');
    }

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentId,
          agency: { id: selectedAgency.id },
        },
      },
    );

    if (!existingAssessment) {
      throw new NotFoundException('Assessment not found.');
    }

    await this.recruiterAssessmentRepository.delete({
      id: existingAssessment.id,
    });

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentRepository =
        entityManager.getRepository(AssessmentEntity);

      await recruiterAssessmentRepository.delete({
        id: existingAssessment.id,
      });

      // TODO: move to queue
      await this.githubService.deleteAssessmentRepo(
        selectedAgency,
        existingAssessment.uid,
      );
    });
  }

  async uploadAssessmentFile(
    session: TokenEntity,
    assessmentId: number,
    file: any,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    // const isOwner = (selectedAgency as any).member.role === 'owner';

    // if (!isOwner) {
    //   throw new NotFoundException('You do not have permission.');
    // }

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentId,
          agency: { id: selectedAgency.id },
        },
      },
    );

    if (!existingAssessment) {
      throw new NotFoundException('Assessment not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentFileRepository =
        entityManager.getRepository(AssessmentFileEntity);

      try {
        const fileLocation = await this.s3UploaderService.uploadFile(file);

        await recruiterAssessmentFileRepository.save({
          name: file.originalname,
          location: fileLocation,
          assessment: existingAssessment,
        });
      } catch (err) {
        console.error(err);
      }
    });
  }
}
