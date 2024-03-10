import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  ManyToOne,
  JoinTable,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { FrameworkEntity } from './framework.entity';

@Entity({ name: 'developer_projects' })
export class DeveloperProjectEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @ManyToOne(() => DeveloperEntity, (developer) => developer.projects, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
