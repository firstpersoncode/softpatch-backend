import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  OneToOne,
  Column,
  JoinColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { FrameworkEntity } from '../framework.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'developer_skills' })
export class DeveloperSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @OneToOne(() => FrameworkEntity, {
    nullable: true,
  })
  @JoinColumn()
  framework: FrameworkEntity;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.skills, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperSkillRepository extends TransactionalRepository<
  DeveloperSkillEntity,
  DeveloperSkillRepository
> {
  constructor(
    @InjectRepository(DeveloperSkillEntity)
    repository: Repository<DeveloperSkillEntity>,
  ) {
    super(DeveloperSkillEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperSkillRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperSkillRepository(repository),
    );
  }
}
