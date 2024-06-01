import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_profiles' })
export class AgencyProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name_of_person: string;

  @Column()
  currency: string;

  @Column()
  company_email: string;

  @Column()
  country: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => AgencyEntity, (agency) => agency.profile, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}
