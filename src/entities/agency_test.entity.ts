import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { CategoryEntity } from './category.entity';

@Entity({ name: 'agency_tests' })
export class AgencyTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  link: string;

  @Column()
  duration: string;

  @Column()
  passing_score: string;

  @Column()
  status: string;

  @ManyToOne(() => CategoryEntity)
  category: CategoryEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.tests, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}
