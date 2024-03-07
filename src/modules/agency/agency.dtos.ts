export class ProfileDto {
  name_of_person: string;
  agency_currency: string;
  company_email: string;
  country: string;
}

export class DeveloperDto {
  id?: number;
  name_of_developer: string;
  dev_email_address: string;
}

export class JobDto {
  id?: number;
  job_title: string;
  job_description: string;
  salary_range: string;
  years_experience: number;
  status: string;
}

export class TestDto {
  id?: number;
  skilltest_title: string;
  category: string;
  test_link: string;
  assigned_developer: string;
  status: string;
}

export class TrainingDto {
  id?: number;
  training_title: string;
  category: string;
  training_link: string;
  assigned_developer: string;
  status: string;
}
