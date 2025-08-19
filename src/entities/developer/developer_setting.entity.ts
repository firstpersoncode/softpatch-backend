import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'developer_settings' })
export class DeveloperSettingEntity {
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

  @OneToOne(() => DeveloperEntity, (developer) => developer.setting, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperSettingRepository extends TransactionalRepository<
  DeveloperSettingEntity,
  DeveloperSettingRepository
> {
  constructor(
    @InjectRepository(DeveloperSettingEntity)
    repository: Repository<DeveloperSettingEntity>,
  ) {
    super(DeveloperSettingEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperSettingRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperSettingRepository(repository),
    );
  }
}
