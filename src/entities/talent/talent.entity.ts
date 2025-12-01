import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { UserEntity } from '../user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentProfileEntity } from './talent_profile.entity';
import { TalentExperienceEntity } from './talent_experience.entity';
import { TalentProjectEntity } from './talent_project.entity';
import { TalentSkillEntity } from './talent_skill.entity';
import { TalentJobPreferenceEntity } from './talent_job_preference.entity';
import { TalentResumeEntity } from './talent_resume.entity';

@Entity({ name: 'talents' })
export class TalentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => TalentProfileEntity, (profile) => profile.talent, {
    nullable: true,
  })
  profile: TalentProfileEntity;

  @OneToMany(() => TalentExperienceEntity, (experience) => experience.talent)
  experiences: TalentExperienceEntity[];

  @OneToMany(() => TalentProjectEntity, (project) => project.talent)
  projects: TalentProjectEntity[];

  @OneToMany(() => TalentSkillEntity, (skill) => skill.talent)
  skills: TalentSkillEntity[];

  @OneToMany(() => TalentResumeEntity, (resume) => resume.talent)
  resumes: TalentResumeEntity[];

  @OneToOne(
    () => TalentJobPreferenceEntity,
    (job_preference) => job_preference.talent,
  )
  job_preference: TalentJobPreferenceEntity;

  @OneToOne(() => UserEntity, (user) => user.talent, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;
}

@Injectable()
export class TalentRepository extends TransactionalRepository<
  TalentEntity,
  TalentRepository
> {
  constructor(
    @InjectRepository(TalentEntity)
    repository: Repository<TalentEntity>,
  ) {
    super(TalentEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentRepository(repository),
    );
  }
}
