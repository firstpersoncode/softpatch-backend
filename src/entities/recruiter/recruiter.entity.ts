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
import { AgencyMemberEntity } from '../agency/agency_member.entity';
import { RecruiterCalendarEntity } from './recruiter_calendar.entity';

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

  @OneToMany(() => RecruiterCalendarEntity, (calendar) => calendar.recruiter)
  calendars: RecruiterCalendarEntity[];

  @OneToMany(() => AgencyMemberEntity, (member) => member.recruiter)
  agencies: AgencyMemberEntity[];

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
