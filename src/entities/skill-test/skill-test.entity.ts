import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToMany,
  OneToMany,
  JoinTable,
} from 'typeorm';
import { FrameworkEntity } from '../framework.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestTaskEntity } from './skill-test_task.entity';

@Entity({ name: 'skill_tests' })
export class SkillTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: false })
  published: boolean;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column({ default: 'Intermediate' })
  level: string;

  @Column({ nullable: true })
  min_score?: number;

  @Column({ nullable: true })
  duration_minutes?: number;

  @Column({ nullable: true })
  duration_hours?: number;

  @Column({ nullable: true })
  duration_days?: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  tags: FrameworkEntity[];

  @OneToMany(() => SkillTestTaskEntity, (task) => task.skill_test)
  tasks: SkillTestTaskEntity[];
}

@Injectable()
export class SkillTestRepository extends TransactionalRepository<
  SkillTestEntity,
  SkillTestRepository
> {
  constructor(
    @InjectRepository(SkillTestEntity)
    repository: Repository<SkillTestEntity>,
  ) {
    super(SkillTestEntity, repository);
  }

  transactional(entityManager: EntityManager): SkillTestRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new SkillTestRepository(repository),
    );
  }
}
