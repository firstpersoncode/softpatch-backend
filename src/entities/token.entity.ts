import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'tokens' })
export class TokenEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  expired_at: Date;

  @Column()
  key: string;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  user: UserEntity;

  @Column({ nullable: true })
  provider: string;

  @Column({ nullable: true })
  access_token: string;

  @Column({ nullable: true })
  refresh_token: string;

  @Column({ nullable: true })
  github_access_token: string;

  @Column({ nullable: true })
  github_refresh_token: string;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'{}'",
    nullable: false,
  })
  state: any;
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
