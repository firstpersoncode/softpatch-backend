import {
  BackgroundField,
  CertificationField,
  ExperienceField,
} from './developer.entity';

export class ProfileDto {
  name: string;
  age: number;
  country: string;
  years_of_experience: number;
  location: string;
  visibility?: string;
  preferences?: string;
  phonenumbers?: string;
  linkedin?: string;
  about?: string;
  backgrounds: BackgroundField[];
  certifications: CertificationField[];
  experiences: ExperienceField[];
}
