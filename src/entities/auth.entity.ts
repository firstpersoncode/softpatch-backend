import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
} from 'typeorm';
import { SessionEntity } from './session.entity';

@Entity({ name: 'auths' })
export class AuthEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  code: string;

  @Column()
  state: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  requested_at: Date;

  @OneToOne(() => SessionEntity, (session) => session.auth, {
    onDelete: 'CASCADE',
  })
  session: SessionEntity;
}
