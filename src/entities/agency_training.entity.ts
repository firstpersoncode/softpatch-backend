import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { CategoryEntity } from './category.entity';

@Entity({ name: 'agency_trainings' })
export class AgencyTrainingEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  link: string;

  @Column()
  duration: string;

  @Column()
  status: string;

  @ManyToOne(() => CategoryEntity)
  category: CategoryEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.trainings, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}
