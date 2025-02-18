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
  contact_name: string;

  @Column()
  contact_email: string;

  @Column()
  currency: string;

  @Column()
  company_name: string;

  @Column()
  company_email: string;

  @Column()
  address_1: string;

  @Column({ nullable: true })
  address_2: string;

  @Column()
  city: string;

  @Column({ nullable: true })
  province: string;

  @Column()
  country: string;

  @Column()
  zipcode: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => AgencyEntity, (agency) => agency.profile, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}
