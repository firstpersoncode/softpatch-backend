import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { AdminEntity } from './admin/admin.entity';
import { AgencyEntity } from './agency/agency.entity';
import { DeveloperEntity } from './developer/developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ClientEntity } from './client/client.entity';

@Entity({ name: 'tokens' })
export class TokenEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  expired_at: Date;

  @Column()
  key: string;

  @Column({ nullable: true })
  value: string;

  @Column({ nullable: true })
  ownerRef: number;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  user: UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>;
}

@Injectable()
export class TokenRepository extends TransactionalRepository<
  TokenEntity,
  TokenRepository
> {
  constructor(
    @InjectRepository(TokenEntity)
    repository: Repository<TokenEntity>,
  ) {
    super(TokenEntity, repository);
  }

  transactional(entityManager: EntityManager): TokenRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TokenRepository(repository),
    );
  }
}
