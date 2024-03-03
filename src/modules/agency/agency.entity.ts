import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from '../user/user.entity';

@Entity({ name: 'agencies' })
export class AgencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name_of_person: string;

  @Column()
  agency_currency: string;

  @Column()
  email_address: string;

  @Column()
  country: string;

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;
}

// {
// 	"username": "agency",
// 	"password": "agency",
// 	"role": "agency"
// }

// {
// 	"name_of_person": "demoagency",
// 	"agency_currency": "SGD",
// 	"email_address": "agency@dev.com",
//   "country": "SG"
// }
