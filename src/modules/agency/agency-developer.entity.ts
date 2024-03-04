import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_developers' })
export class AgencyDeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name_of_developer: string;

  @Column()
  dev_email_address: string;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  agency: AgencyEntity;
}
