import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  Column,
  ManyToMany,
} from 'typeorm';
import { DeveloperProfileEntity } from './developer_profile.entity';
import { DeveloperEducationEntity } from './developer_education.entity';
import { DeveloperCertificationEntity } from './developer_certification.entity';
import { DeveloperExperienceEntity } from './developer_experience.entity';
import { DeveloperProjectEntity } from './developer_project.entity';
import { UserEntity } from '../user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperSkillEntity } from './developer_skill.entity';
import { OrganizationEntity } from '../organization/organization.entity';
import { DeveloperSettingEntity } from './developer_setting.entity';
import { DeveloperEmploymentEntity } from './developer_employment.entity';
import { ScheduleSlotEntity } from '../schedule/schedule_slot.entity';

@Entity({ name: 'developers' })
export class DeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  zoho_ref: string;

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

  @OneToMany(() => DeveloperSkillEntity, (skill) => skill.developer)
  skills: DeveloperSkillEntity[];

  @ManyToMany(
    () => OrganizationEntity,
    (organization) => organization.developers,
  )
  organizations: OrganizationEntity[];

  @OneToOne(() => DeveloperSettingEntity, (setting) => setting.developer)
  @JoinColumn()
  setting: DeveloperSettingEntity;

  @OneToMany(
    () => DeveloperEmploymentEntity,
    (employment) => employment.developer,
  )
  employments: DeveloperEmploymentEntity[];

  @OneToMany(() => ScheduleSlotEntity, (slot) => slot.developer)
  schedule_slots: ScheduleSlotEntity[];

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<DeveloperEntity>;
}

@Injectable()
export class DeveloperRepository extends TransactionalRepository<
  DeveloperEntity,
  DeveloperRepository
> {
  constructor(
    @InjectRepository(DeveloperEntity)
    repository: Repository<DeveloperEntity>,
  ) {
    super(DeveloperEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperRepository(repository),
    );
  }
}
