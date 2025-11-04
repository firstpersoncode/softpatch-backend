import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AssessmentEntity,
  AssessmentRepository,
} from 'src/entities/assessment/assessment.entity';
import { TalentService } from '../talent.service';
import { UserEntity } from 'src/entities/user.entity';
import { FrameworkRepository } from 'src/entities/framework.entity';
import { In, Not } from 'typeorm';

@Injectable()
export class TalentAssessmentService {
  constructor(
    private readonly assessmentRepository: AssessmentRepository,
    private readonly talentService: TalentService,
    private readonly frameworkRepository: FrameworkRepository,
  ) {}

  async getRandomAssessment(
    user: UserEntity,
    frameworkId: number,
  ): Promise<AssessmentEntity> {
    const selectedFramework = await this.frameworkRepository.findOne({
      where: { id: frameworkId },
    });

    if (!selectedFramework) throw new NotFoundException('Framework not found.');

    const entity = await this.talentService.getEntity(user);
    const selectedSkill = entity.skills.find((skill) =>
      skill.frameworks.some(
        (framework) => framework.id === selectedFramework.id,
      ),
    );

    if (!selectedSkill) throw new NotFoundException('Talent skill not found.');

    const completedAssessments = selectedSkill.assessments
      .filter((a) => a.status === 'completed')
      .map((a) => a.assessment.id);

    const assessments = await this.assessmentRepository.find({
      where: [
        {
          ...(completedAssessments.length > 0
            ? { id: Not(In(completedAssessments)) }
            : {}),
          frameworks: { id: selectedFramework.id },
        },
        {
          ...(completedAssessments.length > 0
            ? { id: Not(In(completedAssessments)) }
            : {}),
          tags: { id: selectedFramework.id },
        },
      ],
    });

    if (assessments.length === 0) return null;

    // Return a random assessment from the available ones
    const randomIndex = Math.floor(Math.random() * assessments.length);
    return assessments[randomIndex];
  }
}
