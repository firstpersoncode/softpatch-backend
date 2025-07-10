import { CategoryEntity } from 'src/entities/category.entity';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import { SkillTestTaskEntity } from 'src/entities/skill-test/skill-test_task.entity';
export class EducationDto {
  id?: number;
  name: string;
  start_year: string;
  end_year: string;
}

export class CertificationDto {
  id?: number;
  name: string;
  company: string;
  year: string;
}

export class ExperienceDto {
  id?: number;
  title: string;
  company: string;
  year: string;
  frameworks: FrameworkDto[];
}

export class FrameworkDto {
  id?: number;
  name: string;
  created_at?: Date | string;
}

export class ProjectDto {
  id?: number;
  name: string;
  frameworks: FrameworkDto[];
}

export class AgencyDto {
  id: number;
  profile: any;
}

export class ProfileDto {
  id?: number;
  name?: string;
  dob?: string;
  age?: number;
  country?: string;
  years_of_experience?: number;
  nationality?: string;
  job_title?: string;

  setting_status?: string;
  setting_location?: string;
  setting_work_setup?: string;
  setting_employment_status?: string;
  setting_start_work_hours?: string;
  setting_end_work_hours?: string;
  setting_start_work_date?: Date;

  phonenumber?: string;
  linkedin?: string;
  about?: string;
  draft?: boolean;
}

export class DeveloperDto {
  profile?: ProfileDto;
  educations?: EducationDto[];
  certifications?: CertificationDto[];
  experiences?: ExperienceDto[];
  projects?: ProjectDto[];
  agency?: AgencyDto;
}
export class SkillTestDto {
  title: string;
  duration_minutes: number;
  duration_hours: number;
  duration_days: number;
  category: CategoryEntity;
  files?: any[];
  description?: string;
}

export class TestsFiltersDto {
  search?: string;
  frameworks?: string;
  page: string;
  limit: string;
}

export class TaskQuestionDto {
  id?: number;
  type: string;
  options: any[];
}

export class TaskDto {
  id?: number;
  name?: string;
  points?: number;
  score?: number;
  questions: TaskQuestionDto[];
}

export class SkillTestWithQuestionsCount extends SkillTestEntity {
  tasks: (SkillTestTaskEntity & {
    questions_count?: number;
    questions?: TaskQuestionDto[];
  })[];
}

export class SkillTestResultDto {
  title?: string;
  level?: string;
  score?: number;
  logs?: any[];
  status?: string;
  created_at?: Date;
  updated_at?: Date;
  skills?: any[];
}
