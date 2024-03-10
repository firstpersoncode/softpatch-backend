import { Entity, PrimaryGeneratedColumn, Column, OneToOne } from 'typeorm';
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

  @OneToOne(() => AgencyEntity, (agency) => agency.profile, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}
