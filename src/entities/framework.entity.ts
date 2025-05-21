import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'frameworks' })
export class FrameworkEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  icon: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;
}

@Injectable()
export class FrameworkRepository extends TransactionalRepository<
  FrameworkEntity,
  FrameworkRepository
> {
  constructor(
    @InjectRepository(FrameworkEntity)
    repository: Repository<FrameworkEntity>,
  ) {
    super(FrameworkEntity, repository);
  }

  transactional(entityManager: EntityManager): FrameworkRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new FrameworkRepository(repository),
    );
  }
}
