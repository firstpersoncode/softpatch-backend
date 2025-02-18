import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { UserEntity } from '../user.entity';
import { AdminProfileEntity } from './admin_profile.entity';

@Entity({ name: 'admins' })
export class AdminEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'default' })
  role: string;

  @OneToOne(() => AdminProfileEntity, (profile) => profile.admin, {
    nullable: true,
  })
  @JoinColumn()
  profile: AdminProfileEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<AdminEntity>;
}
