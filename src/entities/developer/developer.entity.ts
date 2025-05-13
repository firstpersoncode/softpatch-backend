import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
  ManyToMany,
} from 'typeorm';
import { DeveloperProfileEntity } from './developer_profile.entity';
import { DeveloperEducationEntity } from './developer_education.entity';
import { DeveloperCertificationEntity } from './developer_certification.entity';
import { DeveloperExperienceEntity } from './developer_experience.entity';
import { DeveloperProjectEntity } from './developer_project.entity';
import { UserEntity } from '../user.entity';
import { AgencyEntity } from '../agency/agency.entity';
import { AgencyTestEntity } from '../agency/agency_test.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestEntity } from '../skill-test/skill-test.entity';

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

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    nullable: true,
  })
  @JoinColumn()
  agency: AgencyEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    nullable: true,
  })
  @JoinColumn()
  invited_by: AgencyEntity;

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<DeveloperEntity>;

  @ManyToMany(() => SkillTestEntity, (skill_test) => skill_test.developers, {
    onDelete: 'NO ACTION',
  })
  @JoinColumn()
  skill_tests: SkillTestEntity[];

  @ManyToMany(
    () => AgencyTestEntity,
    (agency_tests) => agency_tests.developers,
    {
      onDelete: 'NO ACTION',
    },
  )
  agency_tests: AgencyTestEntity[];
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
