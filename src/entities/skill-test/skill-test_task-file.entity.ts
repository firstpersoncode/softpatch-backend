import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestTaskEntity } from './skill-test_task.entity';

@Entity({ name: 'skill_test_task_files' })
export class SkillTestTaskFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(
    () => SkillTestTaskEntity,
    (skill_test_task) => skill_test_task.files,
    {
      onDelete: 'CASCADE',
    },
  )
  skill_test_task: SkillTestTaskEntity;
}

@Injectable()
export class SkillTestTaskFileRepository extends TransactionalRepository<
  SkillTestTaskFileEntity,
  SkillTestTaskFileRepository
> {
  constructor(
    @InjectRepository(SkillTestTaskFileEntity)
    repository: Repository<SkillTestTaskFileEntity>,
  ) {
    super(SkillTestTaskFileEntity, repository);
  }

  transactional(entityManager: EntityManager): SkillTestTaskFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new SkillTestTaskFileRepository(repository),
    );
  }
}
