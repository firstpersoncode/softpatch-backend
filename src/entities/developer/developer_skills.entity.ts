import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  ManyToOne,
  JoinTable,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestEntity } from '../skill-test/skill-test.entity';

@Entity({ name: 'developer_skills' })
export class DeveloperSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  score: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  finished_at: Date;

  @ManyToMany(() => SkillTestEntity)
  @JoinTable()
  skill_tests: SkillTestEntity[];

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
