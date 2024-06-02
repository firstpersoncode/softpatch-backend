import {
  Entity,
  PrimaryGeneratedColumn,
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
import { UserEntity } from '../user.entity';

@Entity({ name: 'developers' })
export class DeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => DeveloperProfileEntity, (profile) => profile.developer, {
    nullable: true,
  })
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

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<DeveloperEntity>;
}
