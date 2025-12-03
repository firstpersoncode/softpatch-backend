import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import { ILike, In } from 'typeorm';
import {
  AssessmentEntity,
  AssessmentRepository,
} from 'src/entities/assessment/assessment.entity';
import { AssessmentFileEntity } from 'src/entities/assessment/assessment_file.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';

export class AssessmentDto {
  id?: number;
  title: string;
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
  ) {}

  async getAssessments(session: TokenEntity, filters: AssessmentFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return [];

    let where: any = {
      type: 'agency-assessment',
      agency: { id: selectedAgency.id },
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

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return 0;

    let where: any = {
      type: 'agency-assessment',
      agency: { id: selectedAgency.id },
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

    return assessment;
  }

  async createAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new NotFoundException('You do not have permission.');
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

      const newAssessment = await recruiterAssessmentRepository.save({
        title: assessmentData.title,
        description: assessmentData.description,
        level: assessmentData.level,
        min_score: assessmentData.min_score,
        frameworks: assessmentData.frameworks,
        type: 'agency-assessment',
        agency: selectedAgency,
        labels,
      });

      return newAssessment;
    });
  }

  async updateAssessment(session: TokenEntity, assessmentData: AssessmentDto) {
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
