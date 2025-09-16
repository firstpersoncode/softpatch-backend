import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
  OneToMany,
  ManyToOne,
} from 'typeorm';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OrganizationDeveloperSkillEntity } from './organization_developer_skill.entity';
import { OrganizationEntity } from './organization.entity';

@Entity({ name: 'organization_developer_profiles' })
export class OrganizationDeveloperProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  location: string;

  @OneToMany(() => OrganizationDeveloperSkillEntity, (skill) => skill.profile)
  skills: OrganizationDeveloperSkillEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => OrganizationEntity, {
    onDelete: 'CASCADE',
  })
  organization: OrganizationEntity;

  @OneToOne(() => DeveloperEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  developer: DeveloperEntity;
}

@Injectable()
export class OrganizationDeveloperProfileRepository extends TransactionalRepository<
  OrganizationDeveloperProfileEntity,
  OrganizationDeveloperProfileRepository
> {
  constructor(
    @InjectRepository(OrganizationDeveloperProfileEntity)
    repository: Repository<OrganizationDeveloperProfileEntity>,
  ) {
    super(OrganizationDeveloperProfileEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): OrganizationDeveloperProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OrganizationDeveloperProfileRepository(repository),
    );
  }
}
