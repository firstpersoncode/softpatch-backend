import { AssessmentEntity, AssessmentRepository } from './assessment.entity';
import {
  AssessmentQuestionEntity,
  AssessmentQuestionRepository,
} from './assessment_question.entity';
import {
  AssessmentTaskEntity,
  AssessmentTaskRepository,
} from './assessment_task.entity';

export const skillAssessmentEntities = [
  AssessmentEntity,
  AssessmentTaskEntity,
  AssessmentQuestionEntity,
];

export const skillAssessmentRepositories = [
  AssessmentRepository,
  AssessmentTaskRepository,
  AssessmentQuestionRepository,
];
