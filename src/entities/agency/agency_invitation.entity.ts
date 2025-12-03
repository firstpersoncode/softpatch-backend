import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { UserEntity } from '../user.entity';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_invitations' })
export class AgencyInvitationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'member' })
  role: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyEntity, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  sender: UserEntity;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  recipient: UserEntity;
}

@Injectable()
export class AgencyInvitationRepository extends TransactionalRepository<
  AgencyInvitationEntity,
  AgencyInvitationRepository
> {
  constructor(
    @InjectRepository(AgencyInvitationEntity)
    repository: Repository<AgencyInvitationEntity>,
  ) {
    super(AgencyInvitationEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyInvitationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyInvitationRepository(repository),
    );
  }
}
