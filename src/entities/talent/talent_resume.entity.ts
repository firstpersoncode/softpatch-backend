import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from './talent.entity';

@Entity({ name: 'talent_resumes' })
@Index(['talent'])
export class TalentResumeEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => TalentEntity, (talent) => talent.resumes, {
    onDelete: 'CASCADE',
  })
  talent: TalentEntity;
}

@Injectable()
export class TalentResumeRepository extends TransactionalRepository<
  TalentResumeEntity,
  TalentResumeRepository
> {
  constructor(
    @InjectRepository(TalentResumeEntity)
    repository: Repository<TalentResumeEntity>,
  ) {
    super(TalentResumeEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentResumeRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentResumeRepository(repository),
    );
  }
}
