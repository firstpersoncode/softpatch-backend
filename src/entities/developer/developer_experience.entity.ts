import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';

@Entity({ name: 'developer_experiences' })
export class DeveloperExperienceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  company: string;

  @Column()
  start_year: string;

  @Column({ nullable: true })
  end_year?: string;

  @Column({ default: false })
  is_current?: boolean;

  @Column({ nullable: true })
  achievement: string;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  custom_frameworks: { name: string }[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.experiences, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperExperienceRepository extends TransactionalRepository<
  DeveloperExperienceEntity,
  DeveloperExperienceRepository
> {
  constructor(
    @InjectRepository(DeveloperExperienceEntity)
    repository: Repository<DeveloperExperienceEntity>,
  ) {
    super(DeveloperExperienceEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperExperienceRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperExperienceRepository(repository),
    );
  }
}
