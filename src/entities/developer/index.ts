import { DeveloperEntity, DeveloperRepository } from './developer.entity';
import {
  DeveloperCertificationEntity,
  DeveloperCertificationRepository,
} from './developer_certification.entity';
import {
  DeveloperEducationEntity,
  DeveloperEducationRepository,
} from './developer_education.entity';
import {
  DeveloperExperienceEntity,
  DeveloperExperienceRepository,
} from './developer_experience.entity';
import {
  DeveloperProfileEntity,
  DeveloperProfileRepository,
} from './developer_profile.entity';
import {
  DeveloperProjectEntity,
  DeveloperProjectRepository,
} from './developer_project.entity';
import {
  DeveloperSkillEntity,
  DeveloperSkillRepository,
} from './developer_skills.entity';

export const developerEntities = [
  DeveloperEntity,
  DeveloperProfileEntity,
  DeveloperEducationEntity,
  DeveloperCertificationEntity,
  DeveloperExperienceEntity,
  DeveloperProjectEntity,
  DeveloperSkillEntity,
];

export const developerRepositories = [
  DeveloperRepository,
  DeveloperProfileRepository,
  DeveloperEducationRepository,
  DeveloperCertificationRepository,
  DeveloperExperienceRepository,
  DeveloperProjectRepository,
  DeveloperSkillRepository,
];
