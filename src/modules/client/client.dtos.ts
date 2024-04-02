export class ProfileDto {
    id?: number;
    full_name: string;
    email: string;
    mobile_phone: string;
    location: string;
    company:string;
    job_title:string;
  }
  
export class ClientDto {
    profile?: ProfileDto;
  }
export class JobDto{
  id?: number;
  title: string;
  description: string;
  salary_range: string;
  years_of_experience: number;
  status: string;
  start_date:Date;
  job_agreement:string;
}