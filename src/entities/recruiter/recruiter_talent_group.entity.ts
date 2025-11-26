import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinTable,
  ManyToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterTalentEntity } from './recruiter_talent.entity';
import { RecruiterEntity } from './recruiter.entity';
import { RecruiterTalentGroupLabelEntity } from './recruiter_talent_group_label.entity';

@Entity({ name: 'recruiter_talent_groups' })
export class RecruiterTalentGroupEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => RecruiterTalentEntity, (talent) => talent.group)
  talents: RecruiterTalentEntity[];

  @ManyToOne(() => RecruiterEntity, { onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;

  @ManyToMany(() => RecruiterTalentGroupLabelEntity, (label) => label.groups)
  @JoinTable()
  labels: RecruiterTalentGroupLabelEntity[];
}

@Injectable()
export class RecruiterTalentGroupRepository extends TransactionalRepository<
  RecruiterTalentGroupEntity,
  RecruiterTalentGroupRepository
> {
  constructor(
    @InjectRepository(RecruiterTalentGroupEntity)
    repository: Repository<RecruiterTalentGroupEntity>,
  ) {
    super(RecruiterTalentGroupEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterTalentGroupRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterTalentGroupRepository(repository),
    );
  }
}
