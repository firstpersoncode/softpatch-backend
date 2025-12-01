import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterTalentGroupEntity } from './recruiter_talent_group.entity';
import { RecruiterEntity } from './recruiter.entity';

@Entity({ name: 'recruiter_talent_group_labels' })
export class RecruiterTalentGroupLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => RecruiterTalentGroupEntity, (group) => group.labels)
  groups: RecruiterTalentGroupEntity[];

  @ManyToOne(() => RecruiterEntity, { onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;
}

@Injectable()
export class RecruiterTalentGroupLabelRepository extends TransactionalRepository<
  RecruiterTalentGroupLabelEntity,
  RecruiterTalentGroupLabelRepository
> {
  constructor(
    @InjectRepository(RecruiterTalentGroupLabelEntity)
    repository: Repository<RecruiterTalentGroupLabelEntity>,
  ) {
    super(RecruiterTalentGroupLabelEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): RecruiterTalentGroupLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterTalentGroupLabelRepository(repository),
    );
  }
}
