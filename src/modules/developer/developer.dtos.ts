import { CategoryEntity } from 'src/entities/category.entity';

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

export class DeveloperZohoContactDto {
  id: string;
  Email: string;
  First_Name: string;
  Last_Name: string;
  Phone: string;
  Mobile: string;
  Date_of_Birth: string;
  Description: string;
  Mailing_Street: string;
  Mailing_City: string;
  Mailing_State: string;
  Mailing_Zip: string;
  Mailing_Country: string;
  Nationality: string;
  Years_of_Experience: number;
  Work_Setup: string;
  Employment_Status: string;
  Work_Start_Hour: string;
  Work_End_Hour: string;
  Work_Start_Date: string;
  Title: string;
  Education: string;
  Certifications: string;
  Experiences: string;
  Projects: string;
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
  categories?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}
