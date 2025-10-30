import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TalentEntity } from './talent.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'talent_job_preferences' })
export class TalentJobPreferenceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  status: string;

  @Column({ type: 'text', array: true, default: [] })
  locations: string[];

  @Column({ type: 'text', array: true, default: [] })
  work_setups: string[];

  @Column({ type: 'text', array: true, default: [] })
  job_arrangements: string[];

  @Column({ type: 'text', array: true, default: [] })
  timezones: string[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => TalentEntity, (talent) => talent.job_preference, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  talent: TalentEntity;
}

@Injectable()
export class TalentJobPreferenceRepository extends TransactionalRepository<
  TalentJobPreferenceEntity,
  TalentJobPreferenceRepository
> {
  constructor(
    @InjectRepository(TalentJobPreferenceEntity)
    repository: Repository<TalentJobPreferenceEntity>,
  ) {
    super(TalentJobPreferenceEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentJobPreferenceRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentJobPreferenceRepository(repository),
    );
  }
}
