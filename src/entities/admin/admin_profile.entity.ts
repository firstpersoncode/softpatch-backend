import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { AdminEntity } from './admin.entity';

@Entity({ name: 'admin_profiles' })
export class AdminProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => AdminEntity, (admin) => admin.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  admin: AdminEntity;
}
