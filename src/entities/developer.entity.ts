import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperProfileEntity } from './developer_profile.entity';
import { DeveloperEducationEntity } from './developer_education.entity';
import { DeveloperCertificationEntity } from './developer_certification.entity';
import { DeveloperExperienceEntity } from './developer_experience.entity';
import { DeveloperProjectEntity } from './developer_project.entity';

@Entity({ name: 'developers' })
export class DeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  username: string;

  @Column()
  password: string;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  registered_at: Date;

  @OneToOne(() => DeveloperProfileEntity, (profile) => profile.developer)
  @JoinColumn()
  profile: DeveloperProfileEntity;

  @OneToMany(() => DeveloperEducationEntity, (education) => education.developer)
  educations: DeveloperEducationEntity[];

  @OneToMany(
    () => DeveloperCertificationEntity,
    (certification) => certification.developer,
  )
  certifications: DeveloperCertificationEntity[];

  @OneToMany(
    () => DeveloperExperienceEntity,
    (experience) => experience.developer,
  )
  experiences: DeveloperExperienceEntity[];

  @OneToMany(() => DeveloperProjectEntity, (project) => project.developer)
  projects: DeveloperProjectEntity[];
}
