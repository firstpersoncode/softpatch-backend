import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { UserEntity } from '../user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ClientProfileEntity } from './client_profile.entity';
import { ClientJobEntity } from './client_job.entity';
import { ScheduleEntity } from '../schedule/schedule.entity';

@Entity({ name: 'clients' })
export class ClientEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => ClientProfileEntity, (profile) => profile.client, {
    nullable: true,
  })
  @JoinColumn()
  profile: ClientProfileEntity;

  @OneToMany(() => ClientJobEntity, (job) => job.client)
  jobs: ClientJobEntity[];

  @OneToMany(() => ScheduleEntity, (schedule) => schedule.client)
  schedules: ScheduleEntity[];

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<ClientEntity>;
}

@Injectable()
export class ClientRepository extends TransactionalRepository<
  ClientEntity,
  ClientRepository
> {
  constructor(
    @InjectRepository(ClientEntity)
    repository: Repository<ClientEntity>,
  ) {
    super(ClientEntity, repository);
  }

  transactional(entityManager: EntityManager): ClientRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ClientRepository(repository),
    );
  }
}
