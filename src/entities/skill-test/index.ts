import { SkillTestEntity, SkillTestRepository } from './skill-test.entity';
import {
  SkillTestTaskFileEntity,
  SkillTestTaskFileRepository,
} from './skill-test_task-file.entity';
import {
  SkillTestTaskQuestionEntity,
  SkillTestTaskQuestionRepository,
} from './skill-test_task-question.entity';
import {
  SkillTestTaskEntity,
  SkillTestTaskRepository,
} from './skill-test_task.entity';

export const skillTestEntities = [
  SkillTestEntity,
  SkillTestTaskEntity,
  SkillTestTaskFileEntity,
  SkillTestTaskQuestionEntity,
];

export const skillTestRepositories = [
  SkillTestRepository,
  SkillTestTaskRepository,
  SkillTestTaskFileRepository,
  SkillTestTaskQuestionRepository,
];
