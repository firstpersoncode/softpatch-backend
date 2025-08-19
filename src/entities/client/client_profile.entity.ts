import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { ClientEntity } from './client.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
@Entity({ name: 'client_profiles' })
export class ClientProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  currency: string;

  @Column({ nullable: true })
  company_name: string;

  @Column({ nullable: true })
  company_email: string;

  @Column({ nullable: true })
  company_number: string;

  @Column({ nullable: true })
  company_position: string;

  @Column({ nullable: true })
  company_location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => ClientEntity, (client) => client.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  client: ClientEntity;
}

@Injectable()
export class ClientProfileRepository extends TransactionalRepository<
  ClientProfileEntity,
  ClientProfileRepository
> {
  constructor(
    @InjectRepository(ClientProfileEntity)
    repository: Repository<ClientProfileEntity>,
  ) {
    super(ClientProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): ClientProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ClientProfileRepository(repository),
    );
  }
}
