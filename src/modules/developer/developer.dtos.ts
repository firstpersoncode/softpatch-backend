import {
  BackgroundField,
  CertificationField,
  ExperienceField,
} from './developer.entity';

export class ProfileDto {
  name: string;
  age: number;
  country: string;
  about?: string;
  backgrounds: BackgroundField[];
  certifications: CertificationField[];
  experiences: ExperienceField[];
}
