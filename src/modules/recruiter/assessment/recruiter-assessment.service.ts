import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import { ILike, In } from 'typeorm';
import {
  AssessmentEntity,
  AssessmentRepository,
} from 'src/entities/assessment/assessment.entity';
import {
  AssessmentLabelEntity,
  AssessmentLabelRepository,
} from 'src/entities/assessment/assessment_label.entity';
import { AssessmentFileEntity } from 'src/entities/assessment/assessment_file.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';

export class AssessmentDto {
  id?: number;
  title: string;
  description: string;
  level: string;
  min_score?: number;
  frameworks: any[];
  labels?: AssessmentLabelEntity[];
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
    private readonly recruiterAssessmentLabelRepository: AssessmentLabelRepository,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getAssessments(session: TokenEntity, filters: AssessmentFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    let where: any = {
      recruiter: { id: recruiter.id },
    };

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      where = {
        ...where,
        labels: { id: In(labels) },
      };
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks.split(',').map(Number);
      where = {
        ...where,
        frameworks: { id: In(frameworks) },
      };
    }

    if (filters.search) {
      where = {
        ...where,
        title: ILike(`%${filters.search}%`),
      };
    }

    const assessments = await this.recruiterAssessmentRepository.find({
      where,
      relations: {
        labels: true,
        frameworks: true,
      },
      order: {
        [sortBy]: sort.toUpperCase() as 'ASC' | 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return assessments;
  }

  async countAssessments(session: TokenEntity, filters: AssessmentFiltersDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    let where: any = {
      recruiter: { id: recruiter.id },
    };

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      where = {
        ...where,
        labels: { id: In(labels) },
      };
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks.split(',').map(Number);
      where = {
        ...where,
        frameworks: { id: In(frameworks) },
      };
    }

    if (filters.search) {
      where = {
        ...where,
        title: ILike(`%${filters.search}%`),
      };
    }

    const count = await this.recruiterAssessmentRepository.count({
      where,
    });

    return count;
  }

  async getAssessmentLabels(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const labels = await this.recruiterAssessmentLabelRepository.find({
      where: { recruiter: { id: recruiter.id } },
    });

    return labels;
  }

  async getAssessmentById(session: TokenEntity, assessmentId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const assessment = await this.recruiterAssessmentRepository.findOne({
      where: {
        id: assessmentId,
        recruiter: { id: recruiter.id },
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

    return assessment;
  }

  async createAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    return this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentRepository =
        entityManager.getRepository(AssessmentEntity);
      const recruiterAssessmentLabelRepository = entityManager.getRepository(
        AssessmentLabelEntity,
      );

      const labels: AssessmentLabelEntity[] =
        assessmentData.labels?.filter((l) => l.id) ?? [];

      let newLabels = assessmentData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await recruiterAssessmentLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            recruiter,
          })),
        );
        labels.push(...newLabels);
      }

      const newAssessment = await recruiterAssessmentRepository.save({
        title: assessmentData.title,
        description: assessmentData.description,
        level: assessmentData.level,
        min_score: assessmentData.min_score,
        frameworks: assessmentData.frameworks,
        type: 'recruiter-assessment',
        recruiter,
        labels,
      });

      return newAssessment;
    });
  }

  async updateAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentData.id,
          recruiter: { id: recruiter.id },
        },
      },
    );

    if (!existingAssessment) {
      throw new NotFoundException('Assessment not found.');
    }

    return this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterAssessmentRepository =
        entityManager.getRepository(AssessmentEntity);
      const recruiterAssessmentLabelRepository = entityManager.getRepository(
        AssessmentLabelEntity,
      );

      const labels: AssessmentLabelEntity[] =
        assessmentData.labels?.filter((l) => l.id) ?? [];

      let newLabels = assessmentData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await recruiterAssessmentLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            recruiter,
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
        description: assessmentData.description,
        level: assessmentData.level,
        min_score: assessmentData.min_score,
        frameworks: assessmentData.frameworks,
        type: 'recruiter-assessment',
        labels,
        recruiter,
      });

      return updatedAssessment;
    });
  }

  async deleteAssessment(session: TokenEntity, assessmentId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentId,
          recruiter: { id: recruiter.id },
        },
      },
    );

    if (!existingAssessment) {
      throw new NotFoundException('Assessment not found.');
    }

    await this.recruiterAssessmentRepository.delete({
      id: existingAssessment.id,
    });
  }

  async uploadAssessmentFile(
    session: TokenEntity,
    assessmentId: number,
    file: any,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const existingAssessment = await this.recruiterAssessmentRepository.findOne(
      {
        where: {
          id: assessmentId,
          recruiter: { id: recruiter.id },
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
