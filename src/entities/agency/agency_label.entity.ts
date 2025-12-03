import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_labels' })
export class AgencyLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyEntity, (agency) => agency.labels, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

@Injectable()
export class AgencyLabelRepository extends TransactionalRepository<
  AgencyLabelEntity,
  AgencyLabelRepository
> {
  constructor(
    @InjectRepository(AgencyLabelEntity)
    repository: Repository<AgencyLabelEntity>,
  ) {
    super(AgencyLabelEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyLabelRepository(repository),
    );
  }
}
