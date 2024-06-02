import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { AuthEntity } from './auth.entity';
import { AdminEntity } from './admin/admin.entity';
import { AgencyEntity } from './agency/agency.entity';
import { DeveloperEntity } from './developer/developer.entity';

@Entity({ name: 'sessions' })
export class SessionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  signed_at: Date;

  @OneToOne(() => AuthEntity, (auth) => auth.session, {
    nullable: true,
  })
  @JoinColumn()
  auth: AuthEntity;

  @OneToOne(() => UserEntity, (user) => user.session, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<AdminEntity | AgencyEntity | DeveloperEntity>;
}
