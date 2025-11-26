import { AssessmentEntity, AssessmentRepository } from './assessment.entity';
import {
  AssessmentFileEntity,
  AssessmentFileRepository,
} from './assessment_file.entity';
import {
  AssessmentLabelEntity,
  AssessmentLabelRepository,
} from './assessment_label.entity';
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
  AssessmentLabelEntity,
  AssessmentFileEntity,
];

export const assessmentRepositories = [
  AssessmentRepository,
  AssessmentTaskRepository,
  AssessmentQuestionRepository,
  AssessmentLabelRepository,
  AssessmentFileRepository,
];
