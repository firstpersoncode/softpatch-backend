// import { Injectable, InternalServerErrorException } from '@nestjs/common';
// import axios, { AxiosInstance } from 'axios';
// import { format } from 'date-fns';
// import {
//   DeveloperEntity,
//   DeveloperRepository,
// } from 'src/entities/developer/developer.entity';
// import { EntityTransactionService } from './entity-transaction.service';
// import {
//   DeveloperProfileEntity,
//   DeveloperProfileRepository,
// } from 'src/entities/developer/developer_profile.entity';
// import {
//   DeveloperEducationEntity,
//   DeveloperEducationRepository,
// } from 'src/entities/developer/developer_education.entity';
// import {
//   DeveloperCertificationEntity,
//   DeveloperCertificationRepository,
// } from 'src/entities/developer/developer_certification.entity';
// import {
//   DeveloperExperienceEntity,
//   DeveloperExperienceRepository,
// } from 'src/entities/developer/developer_experience.entity';
// import {
//   DeveloperProjectEntity,
//   DeveloperProjectRepository,
// } from 'src/entities/developer/developer_project.entity';
// import { UserEntity, UserRepository } from 'src/entities/user.entity';
// import { EntityManager, In } from 'typeorm';
// import { generatePassword } from 'src/utils/helper';
// import { encodePassword } from 'src/utils/bcrypt';
// import { AgencyRepository } from 'src/entities/agency/agency.entity';

// export class DeveloperContactZohoDto {
//   id?: string;
//   softpatch_ref?: number;
//   Email?: string;
//   First_Name?: string;
//   Last_Name?: string;
//   Phone?: string;
//   Mobile?: string;
//   Date_of_Birth?: string;
//   Description?: string;
//   Mailing_Street?: string;
//   Mailing_City?: string;
//   Mailing_State?: string;
//   Mailing_Zip?: string;
//   Mailing_Country?: string;
//   Nationality?: string;
//   Years_of_Experience?: number;
//   Work_Setup?: string;
//   Employment_Status?: string;
//   Work_Start_Hour?: string;
//   Work_End_Hour?: string;
//   Work_Start_Date?: string;
//   Title?: string;
//   Education?: string;
//   Certifications?: string;
//   Experiences?: string;
//   Projects?: string;
// }

// export class DeveloperZohoContactDto {
//   username: string;
//   zoho_ref: string;
//   profile: DeveloperProfileEntity;
//   educations: DeveloperEducationEntity[];
//   certifications: DeveloperCertificationEntity[];
//   experiences: DeveloperExperienceEntity[];
//   projects: DeveloperProjectEntity[];
// }

// export class ContactRef {
//   username: string;
//   zoho_ref: string;
// }

// export class QueryContactsDto {
//   page: string;
//   per_page: string;
// }

// @Injectable()
// export class ZohoMiddlewareService {
//   private readonly client: AxiosInstance = axios.create({
//     baseURL: `${process.env.ZOHO_CONSUMER_URI}/softpatch-zoho/sync/callback`,
//   });

//   constructor(
//     private readonly developerRepository: DeveloperRepository,
//     private readonly developerProfileRepository: DeveloperProfileRepository,
//     private readonly developerEducationRepository: DeveloperEducationRepository,
//     private readonly developerCertificationRepository: DeveloperCertificationRepository,
//     private readonly developerExperienceRepository: DeveloperExperienceRepository,
//     private readonly developerProjectRepository: DeveloperProjectRepository,
//     private readonly agencyRepository: AgencyRepository,
//     private readonly userRepository: UserRepository,
//     private readonly entityTransactionService: EntityTransactionService,
//     // private readonly sendgridService: SendgridService,
//   ) {
//     this.client.interceptors.request.use((request) => {
//       request.headers['X-Api-Key'] = process.env.ZOHO_CONSUMER_KEY;
//       return request;
//     });
//   }

//   async createContact(developer: DeveloperEntity): Promise<string> {
//     const contact = this.transformDeveloperToContact(developer);
//     const res = await this.client.post('/', contact);
//     if (!res.data?.zoho_ref) throw new Error('Zoho ref not found');
//     return res.data.zoho_ref;
//   }

//   async updateContact(developer: DeveloperEntity): Promise<string> {
//     const contact = this.transformDeveloperToContact(developer);
//     if (!contact.id) throw new Error('Contact id is required');
//     const res = await this.client.put(`/${contact.id}`, contact);
//     if (!res.data?.zoho_ref) throw new Error('Zoho ref not found');
//     return res.data.zoho_ref;
//   }

//   // async deleteContact(developerId: DeveloperEntity['id']): Promise<void> {
//   //   return this.client.delete(`/${developerId}`);
//   // }

//   private transformDeveloperToContact(
//     developer: DeveloperEntity,
//   ): DeveloperContactZohoDto {
//     const First_Name = developer.profile?.name.split(' ')[0];
//     const Last_Name = developer.profile?.name.split(' ').slice(1).join(' ');
//     const Date_of_Birth = developer.profile?.dob
//       ? format(new Date(developer.profile.dob), 'yyyy-MM-dd')
//       : undefined;
//     const Phone = developer.profile?.phonenumber;
//     const Nationality = developer.profile?.nationality;
//     const Employment_Status = developer.profile?.setting_employment_status;
//     const Work_Setup = developer.profile?.setting_work_setup;
//     const Work_Start_Hour = developer.profile?.setting_start_work_hours;
//     const Work_End_Hour = developer.profile?.setting_end_work_hours;
//     const Work_Start_Date = developer.profile?.setting_start_work_date
//       ? format(
//           new Date(developer.profile.setting_start_work_date),
//           'yyyy-MM-dd',
//         )
//       : undefined;
//     const Mailing_Country = developer.profile?.country;
//     const Title = developer.profile?.job_title;
//     const Years_of_Experience = developer.profile?.years_of_experience;

//     const Education = developer.educations?.length
//       ? developer.educations
//           .map((education) => {
//             return `${education.degree}:${education.name}:${education.end_year}`;
//           })
//           .join('|')
//       : undefined;

//     const Certifications = developer.certifications?.length
//       ? developer.certifications
//           .map((certification) => {
//             return `${certification.name}:${certification.company}:${certification.year}`;
//           })
//           .join('|')
//       : undefined;

//     const Experiences = developer.experiences?.length
//       ? developer.experiences
//           .map((experience) => {
//             return `${experience.title}:${experience.company}:${experience.start_year}:${experience.is_current ? 'PRESENT' : experience.end_year}`;
//           })
//           .join('|')
//       : undefined;

//     const Projects = developer.projects?.length
//       ? developer.projects
//           .map((project) => {
//             if (project.frameworks?.length)
//               return `${project.name}:${project.frameworks
//                 .map((framework) => framework.name)
//                 .join('-')}`;

//             return `${project.name}:`;
//           })
//           .join('|')
//       : undefined;
//     const Description = developer.profile?.about;

//     const res: DeveloperContactZohoDto = {};

//     if (developer.id) res.softpatch_ref = developer.id;
//     if (developer.zoho_ref) res.id = developer.zoho_ref;
//     if (developer.user?.username) res.Email = developer.user.username;
//     if (First_Name) res.First_Name = First_Name;
//     if (Last_Name) res.Last_Name = Last_Name;
//     if (Date_of_Birth) res.Date_of_Birth = Date_of_Birth;
//     if (Phone) res.Phone = Phone;
//     if (Nationality) res.Nationality = Nationality;
//     if (Employment_Status) res.Employment_Status = Employment_Status;
//     if (Work_Setup) res.Work_Setup = Work_Setup;
//     if (Work_Start_Hour) res.Work_Start_Hour = Work_Start_Hour;
//     if (Work_End_Hour) res.Work_End_Hour = Work_End_Hour;
//     if (Work_Start_Date) res.Work_Start_Date = Work_Start_Date;
//     if (Mailing_Country) res.Mailing_Country = Mailing_Country;
//     if (Title) res.Title = Title;
//     if (Years_of_Experience) res.Years_of_Experience = Years_of_Experience;
//     if (Education) res.Education = Education;
//     if (Certifications) res.Certifications = Certifications;
//     if (Experiences) res.Experiences = Experiences;
//     if (Projects) res.Projects = Projects;
//     if (Description) res.Description = Description;
//     // if (developer.agency?.id)
//     //   res.Account_Name = {
//     //     id: developer.agency.zoho_ref,
//     //     Company: developer.agency.profile.company_name,
//     //   };

//     return res;
//   }

//   async syncContacts(contacts: DeveloperZohoContactDto[]) {
//     if (!contacts || !contacts.length) return;

//     return this.entityTransactionService.transaction(async (entityManager) => {
//       try {
//         for (const contact of contacts) {
//           const user = await this.userRepository.findOne({
//             where: { username: contact.username, entity_role: 'developer' },
//           });

//           if (!user) await this._saveContact(contact, entityManager);
//           else
//             await this._updateContact(
//               user as UserEntity<DeveloperEntity>,
//               contact,
//               entityManager,
//             );

//           console.log('Contact synced', contact.username);
//         }
//       } catch (err) {
//         console.error(err.message);
//         throw new InternalServerErrorException('Failed to sync contacts');
//       }
//     });
//   }

//   async deleteContacts(refs: string) {
//     const zohoRefs = refs.split(',').map((id: string) => id.trim());
//     const contacts = await this.developerRepository.find({
//       where: { zoho_ref: In(zohoRefs) },
//     });

//     return this.entityTransactionService.transaction(async (entityManager) => {
//       const { developerRepository } =
//         this.transactionalRepositories(entityManager);
//       try {
//         for (const contact of contacts) {
//           await developerRepository.update(
//             { id: contact.id },
//             { zoho_ref: null },
//           );
//           console.log('Contact reference deleted', contact.zoho_ref);
//         }
//       } catch (err) {
//         console.error(err.message);
//         throw new InternalServerErrorException(
//           'Failed to delete contact references',
//         );
//       }
//     });
//   }

//   async getContacts(query: QueryContactsDto) {
//     const page = parseInt(query.page || '0');
//     const limit = parseInt(query.per_page || '25');
//     const skip = page * limit;
//     const developers = await this.developerRepository.find({
//       relations: {
//         user: true,
//         profile: true,
//         educations: true,
//         certifications: true,
//         experiences: true,
//         projects: true,
//       },
//       skip,
//       take: limit,
//     });

//     const count = await this.developerRepository.count({
//       skip: skip + developers.length,
//       take: limit,
//     });

//     return {
//       contacts: developers.map(this.transformDeveloperToContact),
//       more_records: count > 0,
//     };
//   }

//   async updateContactRefs(refs: ContactRef[]) {
//     return this.entityTransactionService.transaction(async (entityManager) => {
//       const { developerRepository } =
//         this.transactionalRepositories(entityManager);
//       try {
//         for (const ref of refs) {
//           const user = await this.userRepository.findOne({
//             where: { username: ref.username, entity_role: 'developer' },
//           });

//           if (user)
//             await developerRepository.update(
//               { user: { id: user.id } },
//               { zoho_ref: ref.zoho_ref },
//             );
//         }
//       } catch (err) {
//         console.error(err.message);
//         throw new InternalServerErrorException(
//           'Failed to update contact references',
//         );
//       }
//     });
//   }

//   private async _saveContact(
//     contact: DeveloperZohoContactDto,
//     entityManager: EntityManager,
//   ) {
//     const {
//       userRepository,
//       developerEducationRepository,
//       developerCertificationRepository,
//       developerExperienceRepository,
//       developerProjectRepository,
//       developerRepository,
//       developerProfileRepository,
//     } = this.transactionalRepositories(entityManager);

//     // const userAgency = await this.userRepository.findOne({
//     //   where: { username: 'fpcdatadriver@gmail.com', entity_role: 'agency' },
//     // });

//     // const agency = await this.agencyRepository.findOne({
//     //   where: { user: { id: userAgency.id } },
//     // });

//     const password = generatePassword();
//     const hashedPassword = await encodePassword(password);

//     const newUser = await userRepository.save({
//       username: contact.username,
//       password: hashedPassword,
//       entity_role: 'developer',
//     });

//     const developer = await developerRepository.save({
//       zoho_ref: contact.zoho_ref,
//       user: newUser,
//       // agency,
//     });

//     const profile = {
//       name: contact.profile.name,
//       dob: contact.profile.dob ? new Date(contact.profile.dob) : undefined,
//       age: contact.profile.age
//         ? Number(contact.profile.age)
//         : contact.profile.dob
//           ? new Date().getFullYear() -
//             new Date(contact.profile.dob).getFullYear()
//           : undefined,
//       country: contact.profile.country,
//       job_title: contact.profile.job_title,
//       years_of_experience: contact.profile.years_of_experience
//         ? Number(contact.profile.years_of_experience)
//         : undefined,
//       nationality: contact.profile.nationality,
//       phonenumber: contact.profile.phonenumber,
//       about: contact.profile.about,
//       setting_status: contact.profile.setting_status,
//       setting_location: contact.profile.setting_location,
//       setting_work_setup: contact.profile.setting_work_setup,
//       setting_employment_status: contact.profile.setting_employment_status,
//       setting_start_work_hours: contact.profile.setting_start_work_hours,
//       setting_end_work_hours: contact.profile.setting_end_work_hours,
//       setting_start_work_date: contact.profile.setting_start_work_date,
//     };

//     await developerProfileRepository.save({
//       ...profile,
//       developer,
//     });

//     for (const education of contact.educations) {
//       await developerEducationRepository.save({
//         degree: education.degree,
//         name: education.name,
//         start_year: education.start_year,
//         end_year: education.end_year,
//         developer,
//       });
//     }

//     for (const certification of contact.certifications) {
//       await developerCertificationRepository.save({
//         name: certification.name,
//         company: certification.company,
//         year: certification.year,
//         developer,
//       });
//     }

//     for (const experience of contact.experiences) {
//       await developerExperienceRepository.save({
//         title: experience.title,
//         company: experience.company,
//         start_year: experience.start_year,
//         end_year: experience.end_year,
//         developer,
//       });
//     }

//     for (const project of contact.projects) {
//       await developerProjectRepository.save({
//         name: project.name,
//         custom_frameworks: project.custom_frameworks,
//         developer,
//       });
//     }

//     // const emailTemplate = {
//     //   subject: 'You are invited as a Developer of Softpatch',
//     //   to: newUser.username,
//     //   html: `
//     //           <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
//     //           <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
//     //           <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
//     //           <div style="text-align:center"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/signin?uid=${encodeURIComponent(newUser.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a></div>
//     //           `,
//     // };

//     // try {
//     //   await this.sendgridService.send(emailTemplate as MailDataRequired);
//     // } catch (err) {
//     //   throw new InternalServerErrorException(err.message);
//     // }
//   }

//   private async _updateContact(
//     user: UserEntity<DeveloperEntity>,
//     contact: DeveloperZohoContactDto,
//     entityManager: EntityManager,
//   ) {
//     const {
//       developerEducationRepository,
//       developerCertificationRepository,
//       developerExperienceRepository,
//       developerProjectRepository,
//       developerProfileRepository,
//     } = this.transactionalRepositories(entityManager);

//     // const userAgency = await this.userRepository.findOne({
//     //   where: { username: 'fpcdatadriver@gmail.com', entity_role: 'agency' },
//     // });

//     // const agency = await this.agencyRepository.findOne({
//     //   where: { user: { id: userAgency.id } },
//     // });

//     const developer = await this.developerRepository.findOne({
//       where: { user: { id: user.id } },
//       relations: { profile: true },
//     });

//     await this.developerRepository.update(
//       { id: developer.id },
//       {
//         zoho_ref: contact.zoho_ref,
//         // agency,
//       },
//     );

//     const profile = {
//       name: contact.profile.name,
//       dob: contact.profile.dob ? new Date(contact.profile.dob) : undefined,
//       age: contact.profile.age
//         ? Number(contact.profile.age)
//         : contact.profile.dob
//           ? new Date().getFullYear() -
//             new Date(contact.profile.dob).getFullYear()
//           : undefined,
//       country: contact.profile.country,
//       job_title: contact.profile.job_title,
//       years_of_experience: contact.profile.years_of_experience
//         ? Number(contact.profile.years_of_experience)
//         : undefined,
//       nationality: contact.profile.nationality,
//       phonenumber: contact.profile.phonenumber,
//       about: contact.profile.about,
//       setting_status: contact.profile.setting_status,
//       setting_location: contact.profile.setting_location,
//       setting_work_setup: contact.profile.setting_work_setup,
//       setting_employment_status: contact.profile.setting_employment_status,
//       setting_start_work_hours: contact.profile.setting_start_work_hours,
//       setting_end_work_hours: contact.profile.setting_end_work_hours,
//       setting_start_work_date: contact.profile.setting_start_work_date,
//     };

//     if (developer.profile?.id)
//       await developerProfileRepository.update(
//         { id: developer.profile.id },
//         profile,
//       );
//     else
//       await developerProfileRepository.save({
//         ...profile,
//         developer,
//       });

//     await developerEducationRepository.delete({
//       developer: { id: developer.id },
//     });

//     for (const education of contact.educations) {
//       await developerEducationRepository.save({
//         degree: education.degree,
//         name: education.name,
//         start_year: education.start_year,
//         end_year: education.end_year,
//         developer,
//       });
//     }

//     await developerCertificationRepository.delete({
//       developer: { id: developer.id },
//     });

//     for (const certification of contact.certifications) {
//       await developerCertificationRepository.save({
//         name: certification.name,
//         company: certification.company,
//         year: certification.year,
//         developer,
//       });
//     }

//     await developerExperienceRepository.delete({
//       developer: { id: developer.id },
//     });

//     for (const experience of contact.experiences) {
//       await developerExperienceRepository.save({
//         title: experience.title,
//         company: experience.company,
//         start_year: experience.start_year,
//         end_year: experience.end_year,
//         developer,
//       });
//     }

//     await developerProjectRepository.delete({
//       developer: { id: developer.id },
//     });

//     for (const project of contact.projects) {
//       await developerProjectRepository.save({
//         name: project.name,
//         custom_frameworks: project.custom_frameworks,
//         developer,
//       });
//     }
//   }

//   private transactionalRepositories(entityManager: EntityManager) {
//     return {
//       developerRepository:
//         this.developerRepository.transactional(entityManager),
//       developerProfileRepository:
//         this.developerProfileRepository.transactional(entityManager),
//       developerEducationRepository:
//         this.developerEducationRepository.transactional(entityManager),
//       developerCertificationRepository:
//         this.developerCertificationRepository.transactional(entityManager),
//       developerExperienceRepository:
//         this.developerExperienceRepository.transactional(entityManager),
//       developerProjectRepository:
//         this.developerProjectRepository.transactional(entityManager),
//       agencyRepository: this.agencyRepository.transactional(entityManager),
//       userRepository: this.userRepository.transactional(entityManager),
//     };
//   }
// }
