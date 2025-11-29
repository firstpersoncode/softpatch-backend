import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserEntity } from '../user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterProfileEntity } from './recruiter_profile.entity';
import { CompanyMemberEntity } from '../company/company_member.entity';

@Entity({ name: 'recruiters' })
export class RecruiterEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => RecruiterProfileEntity, (profile) => profile.recruiter, {
    nullable: true,
  })
  profile: RecruiterProfileEntity;

  @OneToMany(() => CompanyMemberEntity, (member) => member.recruiter)
  companies: CompanyMemberEntity[];

  @OneToOne(() => UserEntity, (user) => user.recruiter, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;
}

@Injectable()
export class RecruiterRepository extends TransactionalRepository<
  RecruiterEntity,
  RecruiterRepository
> {
  constructor(
    @InjectRepository(RecruiterEntity)
    repository: Repository<RecruiterEntity>,
  ) {
    super(RecruiterEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterRepository(repository),
    );
  }
}
