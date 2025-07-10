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
import { DeveloperEntity } from './developer.entity';
import { SkillTestEntity } from '../skill-test/skill-test.entity';

class DeveloperSkillTaskQuestionHistory {
  index: number;
  id: number;
  type: string;
  options: { oid: number; case: string; value?: any; selected?: boolean }[];
}

export class DeveloperSkillTaskHistory {
  id: number;
  name: string;
  points: number;
  score: number;
  questions: DeveloperSkillTaskQuestionHistory[];
}

export class DeveloperSkillTaskHistoryLogs {
  type: string;
  title: string;
  message: string;
  created_at: Date;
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

  @Column({ nullable: true })
  updated_at: Date;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  tasks: DeveloperSkillTaskHistory[];

  @ManyToOne(() => DeveloperSkillEntity, (skill) => skill.history, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  skill: DeveloperSkillEntity;

  @ManyToOne(() => SkillTestEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  skillTest: SkillTestEntity;

  @ManyToOne(() => DeveloperEntity, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  tags: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  logs: DeveloperSkillTaskHistoryLogs[];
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
