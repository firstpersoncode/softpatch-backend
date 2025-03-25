import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'developer_certifications' })
export class DeveloperCertificationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  company: string;

  @Column()
  year: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.certifications, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperCertificationRepository extends TransactionalRepository<
  DeveloperCertificationEntity,
  DeveloperCertificationRepository
> {
  constructor(
    @InjectRepository(DeveloperCertificationEntity)
    repository: Repository<DeveloperCertificationEntity>,
  ) {
    super(DeveloperCertificationEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): DeveloperCertificationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperCertificationRepository(repository),
    );
  }
}
