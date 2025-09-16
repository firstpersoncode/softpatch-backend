import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';
import { OrganizationDeveloperProfileEntity } from './organization_developer_profile.entity';

@Entity({ name: 'organization_developer_skills' })
export class OrganizationDeveloperSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @ManyToOne(() => FrameworkEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  framework: FrameworkEntity;

  @ManyToOne(
    () => OrganizationDeveloperProfileEntity,
    (profile) => profile.skills,
    {
      onDelete: 'CASCADE',
    },
  )
  profile: OrganizationDeveloperProfileEntity;
}

@Injectable()
export class OrganizationDeveloperSkillRepository extends TransactionalRepository<
  OrganizationDeveloperSkillEntity,
  OrganizationDeveloperSkillRepository
> {
  constructor(
    @InjectRepository(OrganizationDeveloperSkillEntity)
    repository: Repository<OrganizationDeveloperSkillEntity>,
  ) {
    super(OrganizationDeveloperSkillEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): OrganizationDeveloperSkillRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OrganizationDeveloperSkillRepository(repository),
    );
  }
}
