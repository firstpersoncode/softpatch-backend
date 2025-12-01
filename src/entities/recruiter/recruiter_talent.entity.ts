import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from '../talent/talent.entity';
import { RecruiterTalentGroupEntity } from './recruiter_talent_group.entity';
import { RecruiterEntity } from './recruiter.entity';

@Entity({ name: 'recruiter_talents' })
export class RecruiterTalentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TalentEntity, { onDelete: 'CASCADE' })
  talent: TalentEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => RecruiterTalentGroupEntity, (group) => group.talents, {
    onDelete: 'CASCADE',
  })
  group: RecruiterTalentGroupEntity;

  @ManyToOne(() => RecruiterEntity, { onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;
}

@Injectable()
export class RecruiterTalentRepository extends TransactionalRepository<
  RecruiterTalentEntity,
  RecruiterTalentRepository
> {
  constructor(
    @InjectRepository(RecruiterTalentEntity)
    repository: Repository<RecruiterTalentEntity>,
  ) {
    super(RecruiterTalentEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterTalentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterTalentRepository(repository),
    );
  }
}
