export class ProfileDto {
  id?: number;
  name: string;
  currency: string;
  company_name: string;
  company_email: string;
  company_number: string;
  company_position: string;
  company_location: string;
}

export class FrameworkDto {
  id?: number;
  name: string;
  created_at?: Date | string;
  is_required?: boolean;
}

export class ClientJobDto {
  id?: number;
  title: string;
  description: string;
  salary_min: number;
  salary_max?: number;
  years_of_experience: number;
  location: string;
  timezone: string;
  job_arrangement: string;
  salary_currency: string;
  salary_frequency: string;
  work_setup: string;
  frameworks: FrameworkDto[];
  optional_frameworks: FrameworkDto[];
  files?: {
    id?: number;
    name: string;
    location: string;
  }[];
}

export class JobsFiltersDto {
  search?: string;
  salary_min?: number;
  salary_max?: number;
  work_setups?: string;
  job_arrangements?: string;
  frameworks?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}
