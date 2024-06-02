import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
} from 'typeorm';
import { SessionEntity } from './session.entity';

@Entity({ name: 'users' })
export class UserEntity<EntityType> {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  username: string;

  @Column()
  password: string;

  @Column({ default: true })
  active: boolean;

  @Column()
  entity_role: 'admin' | 'agency' | 'developer';

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  registered_at: Date;

  @OneToOne(() => SessionEntity, (session) => session.user)
  session: SessionEntity;

  entity: EntityType;
}
