import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
  ManyToMany,
  JoinTable,
} from 'typeorm';

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperSkillEntity } from './developer_skill.entity';
import { FrameworkEntity } from '../framework.entity';

class DeveloperSkillTaskQuestionHistory {
  type: string;
  options: { value?: any; selected: boolean }[];
}

class DeveloperSkillTaskHistory {
  name: string;
  points: number;
  score: number;
  questions: DeveloperSkillTaskQuestionHistory[];
}

@Entity({ name: 'developer_skill_history' })
export class DeveloperSkillHistoryEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  score: number;

  @Column({ nullable: true })
  status: string;

  @Column()
  title: string;

  @Column()
  level: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  tasks: DeveloperSkillTaskHistory[];

  @ManyToOne(() => DeveloperSkillEntity, (skill) => skill.history, {
    onDelete: 'CASCADE',
  })
  skill: DeveloperSkillEntity;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  tags: FrameworkEntity[];
}

@Injectable()
export class DeveloperSkillHistoryRepository extends TransactionalRepository<
  DeveloperSkillHistoryEntity,
  DeveloperSkillHistoryRepository
> {
  constructor(
    @InjectRepository(DeveloperSkillHistoryEntity)
    repository: Repository<DeveloperSkillHistoryEntity>,
  ) {
    super(DeveloperSkillHistoryEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperSkillHistoryRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperSkillHistoryRepository(repository),
    );
  }
}
