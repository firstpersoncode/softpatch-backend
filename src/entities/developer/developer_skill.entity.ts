import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperSkillHistoryEntity } from './developer_skill-history.entity';
import { FrameworkEntity } from '../framework.entity';

@Entity({ name: 'developer_skills' })
export class DeveloperSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ default: 0 })
  score: number;

  @Column({ nullable: true })
  status: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @OneToMany(() => DeveloperSkillHistoryEntity, (history) => history.skill)
  history: DeveloperSkillHistoryEntity[];

  @ManyToOne(() => FrameworkEntity, {
    onDelete: 'NO ACTION',
  })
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
