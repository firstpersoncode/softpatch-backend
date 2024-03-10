import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'files' })
export class FileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  storage: string;
}
