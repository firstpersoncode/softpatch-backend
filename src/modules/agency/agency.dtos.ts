import { CategoryEntity } from 'src/entities/category.entity';

export class ProfileDto {
  id?: number;
  company_name: string;
  company_email: string;
  contact_name: string;
  contact_email: string;
  currency: string;
  address_1: string;
  address_2?: string;
  city: string;
  province: string;
  country: string;
  zipcode: string;
}

export class JobDto {
  id?: number;
  title: string;
  description: string;
  salary_range: string;
  years_of_experience: number;
  status: string;
}

export class TestDto {
  id?: number;
  title: string;
  link: string;
  duration: string;
  passing_score: string;
  status: string;
}

export class TrainingDto {
  id?: number;
  title: string;
  link: string;
  duration: string;
  status: string;
}

export class InvitedDeveloperDto {
  username: string;
}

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
  profile?: any;
}

export class DevProfileDto {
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
  profile?: DevProfileDto;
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

export class DevelopersFiltersDto {
  search?: string;
  statuses?: string;
  profileStatuses?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}

export class TestsFiltersDto {
  search?: string;
  categories?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}
