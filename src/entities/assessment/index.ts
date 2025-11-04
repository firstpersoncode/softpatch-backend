import { AssessmentEntity, AssessmentRepository } from './assessment.entity';
import {
  AssessmentQuestionEntity,
  AssessmentQuestionRepository,
} from './assessment_question.entity';
import {
  AssessmentTaskEntity,
  AssessmentTaskRepository,
} from './assessment_task.entity';

export const assessmentEntities = [
  AssessmentEntity,
  AssessmentTaskEntity,
  AssessmentQuestionEntity,
];

export const assessmentRepositories = [
  AssessmentRepository,
  AssessmentTaskRepository,
  AssessmentQuestionRepository,
];
