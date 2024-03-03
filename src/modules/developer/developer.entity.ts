import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from '../user/user.entity';

export class BackgroundField {
  years_of_experience: number;
  location: string;
  education: string;
  start_date: Date;
  end_date: Date;
}

export class CertificationField {
  name: string;
  company: string;
  year: number;
}

export class ExperienceField {
  title: string;
  company: string;
  year: number;
}

@Entity({ name: 'developers' })
export class DeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  age: number;

  @Column()
  country: string;

  @Column({ nullable: true })
  about?: string;

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  backgrounds?: BackgroundField[];

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  certifications?: CertificationField[];

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  experiences?: ExperienceField[];

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;
}

// {
// 	"username": "developer",
// 	"password": "developer",
// 	"role": "developer"
// }

// {
// 	"name": "demodeveloper",
// 	"age": 17,
// 	"country": "ID",
// 	"backgrounds": [
// 		{
// 			"years_of_experience": 7,
// 			"location": "ANY",
// 			"education": "ANY",
// 			"start_date": "Sun Mar 03 2024 19:45:23 GMT+0700 (Western Indonesia Time)",
// 			"end_date": "Sun Mar 03 2024 19:45:23 GMT+0700 (Western Indonesia Time)"
// 		}
// 	]
// }
