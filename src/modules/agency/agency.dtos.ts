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

export class AgencyDto {
  profile?: ProfileDto;
}

export class DeveloperDto {
  id?: number;
  employment_status: string;
  work_setup: string;
  work_hours: string;
  start_date: Date;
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
