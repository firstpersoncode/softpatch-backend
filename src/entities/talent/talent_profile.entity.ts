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

@Entity({ name: 'talent_profiles' })
export class TalentProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  dob: Date;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  job_title: string;

  @Column({ nullable: true })
  years_of_experience: number;

  @Column({ nullable: true })
  nationality: string;

  @Column({ nullable: true })
  about: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => TalentEntity, (talent) => talent.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  talent: TalentEntity;
}

@Injectable()
export class TalentProfileRepository extends TransactionalRepository<
  TalentProfileEntity,
  TalentProfileRepository
> {
  constructor(
    @InjectRepository(TalentProfileEntity)
    repository: Repository<TalentProfileEntity>,
  ) {
    super(TalentProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentProfileRepository(repository),
    );
  }
}
