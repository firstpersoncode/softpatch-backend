import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestEntity } from './skill-test/skill-test.entity';

@Entity({ name: 'frameworks' })
export class FrameworkEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => SkillTestEntity, (skill_test) => skill_test.frameworks)
  skill_tests: SkillTestEntity[];
}

@Injectable()
export class FrameworkRepository extends TransactionalRepository<
  FrameworkEntity,
  FrameworkRepository
> {
  constructor(
    @InjectRepository(FrameworkEntity)
    repository: Repository<FrameworkEntity>,
  ) {
    super(FrameworkEntity, repository);
  }

  transactional(entityManager: EntityManager): FrameworkRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new FrameworkRepository(repository),
    );
  }
}
