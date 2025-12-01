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
import { CompanyEntity } from '../company/company.entity';
import { OpeningEntity } from './opening.entity';

@Entity({ name: 'opening_labels' })
export class OpeningLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => OpeningEntity, (opening) => opening.labels)
  openings: OpeningEntity[];

  @ManyToOne(() => CompanyEntity, { onDelete: 'CASCADE' })
  company: CompanyEntity;
}

@Injectable()
export class OpeningLabelRepository extends TransactionalRepository<
  OpeningLabelEntity,
  OpeningLabelRepository
> {
  constructor(
    @InjectRepository(OpeningLabelEntity)
    repository: Repository<OpeningLabelEntity>,
  ) {
    super(OpeningLabelEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningLabelRepository(repository),
    );
  }
}
