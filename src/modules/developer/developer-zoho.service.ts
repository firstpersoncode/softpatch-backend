import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { DeveloperProfileRepository } from 'src/repositories/developer/developer_profile.repository';
import { DeveloperEducationRepository } from 'src/repositories/developer/developer_education.repository';
import { DeveloperCertificationRepository } from 'src/repositories/developer/developer_certification.repository';
import { DeveloperExperienceRepository } from 'src/repositories/developer/developer_experience.repository';
import { DeveloperProjectRepository } from 'src/repositories/developer/developer_project.repository';
import { EntityManager, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { UserEntity } from 'src/entities/user.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { DeveloperZohoContactDto } from './developer.dtos';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';

type ContactNormalize = DeveloperProfileEntity & {
  username: string;
  zoho_ref: string;
  educations: DeveloperEducationEntity[];
  certifications: DeveloperCertificationEntity[];
  experiences: DeveloperExperienceEntity[];
  projects: DeveloperProjectEntity[];
};

@Injectable()
export class DeveloperZohoService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly developerEducationRepository: DeveloperEducationRepository,
    private readonly developerCertificationRepository: DeveloperCertificationRepository,
    private readonly developerExperienceRepository: DeveloperExperienceRepository,
    private readonly developerProjectRepository: DeveloperProjectRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly userRepository: UserRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async syncContacts(contacts: DeveloperZohoContactDto[]) {
    if (!contacts || !contacts.length) return;
    const normalized = contacts.map((contact) =>
      this.normalizeContact(contact),
    );

    return this.entityTransactionService.transaction(async (entityManager) => {
      try {
        for (const contact of normalized) {
          const user = await this.userRepository.findOne({
            where: { username: contact.username, entity_role: 'developer' },
          });

          if (!user) await this.saveContact(contact, entityManager);
          else
            await this.updateContact(
              user as UserEntity<DeveloperEntity>,
              contact,
              entityManager,
            );

          console.log('Contact synced', contact.username);
        }
      } catch (err) {
        console.error(err.message);
        throw new InternalServerErrorException('Failed to sync contacts');
      }
    });
  }

  async deleteContacts(refs: string) {
    const zohoRefs = refs.split(',').map((id: string) => id.trim());
    const contacts = await this.developerRepository.find({
      where: { zoho_ref: In(zohoRefs) },
    });

    return this.entityTransactionService.transaction(async (entityManager) => {
      const { developerRepository } =
        this.transactionalRepositories(entityManager);
      try {
        for (const contact of contacts) {
          await developerRepository.delete({ id: contact.id });
          console.log('Contact deleted', contact.zoho_ref);
        }
      } catch (err) {
        console.error(err.message);
        throw new InternalServerErrorException('Failed to delete contacts');
      }
    });
  }

  private async saveContact(
    contact: ContactNormalize,
    entityManager: EntityManager,
  ) {
    const {
      userRepository,
      developerEducationRepository,
      developerCertificationRepository,
      developerExperienceRepository,
      developerProjectRepository,
      developerRepository,
      developerProfileRepository,
    } = this.transactionalRepositories(entityManager);

    const userAgency = await this.userRepository.findOne({
      where: { username: 'fpcdatadriver@gmail.com', entity_role: 'agency' },
    });

    const agency = await this.agencyRepository.findOne({
      where: { user: { id: userAgency.id } },
    });

    const password = generatePassword();
    const hashedPassword = await encodePassword(password);

    const newUser = await userRepository.save({
      username: contact.username,
      password: hashedPassword,
      entity_role: 'developer',
    });

    const developer = await developerRepository.save({
      zoho_ref: contact.zoho_ref,
      user: newUser,
      agency,
    });

    await developerProfileRepository.save({
      name: contact.name,
      age: contact.age,
      country: contact.country,
      job_title: contact.job_title,
      nationality: contact.nationality,
      years_of_experience: contact.years_of_experience,
      about: contact.about,
      phonenumber: contact.phonenumber,
      setting_location: contact.setting_location,
      setting_work_setup: contact.setting_work_setup,
      setting_employment_status: contact.setting_employment_status,
      setting_start_work_hours: contact.setting_start_work_hours,
      setting_end_work_hours: contact.setting_end_work_hours,
      setting_start_work_date: contact.setting_start_work_date,

      developer,
    });

    for (const education of contact.educations) {
      await developerEducationRepository.save({
        degree: education.degree,
        name: education.name,
        start_year: education.start_year,
        end_year: education.end_year,
        developer,
      });
    }

    for (const certification of contact.certifications) {
      await developerCertificationRepository.save({
        name: certification.name,
        company: certification.company,
        year: certification.year,
        developer,
      });
    }

    for (const experience of contact.experiences) {
      await developerExperienceRepository.save({
        title: experience.title,
        company: experience.company,
        start_year: experience.start_year,
        end_year: experience.end_year,
        developer,
      });
    }

    for (const project of contact.projects) {
      await developerProjectRepository.save({
        name: project.name,
        custom_frameworks: project.custom_frameworks,
        developer,
      });
    }
  }

  private async updateContact(
    user: UserEntity<DeveloperEntity>,
    contact: ContactNormalize,
    entityManager: EntityManager,
  ) {
    const {
      developerEducationRepository,
      developerCertificationRepository,
      developerExperienceRepository,
      developerProjectRepository,
      developerProfileRepository,
    } = this.transactionalRepositories(entityManager);

    const userAgency = await this.userRepository.findOne({
      where: { username: 'fpcdatadriver@gmail.com', entity_role: 'agency' },
    });

    const agency = await this.agencyRepository.findOne({
      where: { user: { id: userAgency.id } },
    });

    const developer = await this.developerRepository.findOne({
      where: { user: { id: user.id } },
      relations: { profile: true },
    });

    await this.developerRepository.update(
      { id: developer.id },
      {
        zoho_ref: contact.zoho_ref,
        agency,
      },
    );

    await developerProfileRepository.update(
      { id: developer.profile.id },
      {
        name: contact.name,
        age: contact.age,
        country: contact.country,
        job_title: contact.job_title,
        nationality: contact.nationality,
        years_of_experience: contact.years_of_experience,
        phonenumber: contact.phonenumber,
        about: contact.about,
        setting_location: contact.setting_location,
        setting_work_setup: contact.setting_work_setup,
        setting_employment_status: contact.setting_employment_status,
        setting_start_work_hours: contact.setting_start_work_hours,
        setting_end_work_hours: contact.setting_end_work_hours,
        setting_start_work_date: contact.setting_start_work_date,
      },
    );

    console.log(developer.id);

    await developerEducationRepository.delete({
      developer: { id: developer.id },
    });

    for (const education of contact.educations) {
      await developerEducationRepository.save({
        degree: education.degree,
        name: education.name,
        start_year: education.start_year,
        end_year: education.end_year,
        developer,
      });
    }

    await developerCertificationRepository.delete({
      developer: { id: developer.id },
    });

    for (const certification of contact.certifications) {
      await developerCertificationRepository.save({
        name: certification.name,
        company: certification.company,
        year: certification.year,
        developer,
      });
    }

    await developerExperienceRepository.delete({
      developer: { id: developer.id },
    });

    for (const experience of contact.experiences) {
      await developerExperienceRepository.save({
        title: experience.title,
        company: experience.company,
        start_year: experience.start_year,
        end_year: experience.end_year,
        developer,
      });
    }

    await developerProjectRepository.delete({
      developer: { id: developer.id },
    });

    for (const project of contact.projects) {
      await developerProjectRepository.save({
        name: project.name,
        custom_frameworks: project.custom_frameworks,
        developer,
      });
    }
  }

  private normalizeContact(contact: DeveloperZohoContactDto): ContactNormalize {
    const username = contact.Email;
    const zoho_ref = contact.id;
    const name =
      contact.First_Name + (contact.Last_Name ? ' ' + contact.Last_Name : '');
    const age = contact.Date_of_Birth
      ? new Date().getFullYear() - new Date(contact.Date_of_Birth).getFullYear()
      : null;
    const country = contact.Mailing_Country;
    const nationality = contact.Nationality;
    const years_of_experience = contact.Years_of_Experience;
    const phonenumber = contact.Phone;
    const setting_location = contact.Mailing_Country;
    const setting_work_setup = contact.Work_Setup;
    const setting_employment_status = contact.Employment_Status;
    const setting_start_work_hours = contact.Work_Start_Hour;
    const setting_end_work_hours = contact.Work_End_Hour;
    const setting_start_work_date = contact.Work_Start_Date
      ? new Date(contact.Work_Start_Date)
      : null;
    const job_title = contact.Title;
    const about = contact.Description;

    const educations =
      contact.Education?.split('|').map((education) => {
        const [degree, name, end_year] = education.split(':');
        return {
          id: null,
          created_at: null,
          developer: null,
          degree,
          name,
          start_year: String(Number(end_year) - 3),
          end_year,
        };
      }) ?? [];

    const certifications =
      contact.Certifications?.split('|').map((certification) => {
        const [name, company, year] = certification.split(':');
        return {
          id: null,
          created_at: null,
          developer: null,
          name,
          company,
          year,
        };
      }) ?? [];

    const experiences =
      contact.Experiences?.split('|').map((experience) => {
        const [title, company, end_year] = experience.split(':');
        return {
          id: null,
          created_at: null,
          developer: null,
          achievement: null,
          title,
          company,
          start_year: String(Number(end_year) - 1),
          end_year,
        };
      }) ?? [];

    const projects =
      contact.Projects?.split('|').map((project) => {
        const [name, frameworks] = project.split(':');
        return {
          id: null,
          created_at: null,
          developer: null,
          name,
          custom_frameworks: frameworks.split('-').map((f) => ({ name: f })),
          frameworks: [],
        };
      }) ?? [];

    return {
      id: null,
      zoho_ref,
      linkedin: null,
      setting_status: null,
      draft: true,
      created_at: null,
      developer: null,
      username,
      name,
      age,
      country,
      job_title,
      nationality,
      about,
      years_of_experience,
      phonenumber,
      setting_location,
      setting_work_setup,
      setting_employment_status,
      setting_start_work_hours,
      setting_end_work_hours,
      setting_start_work_date,
      educations,
      certifications,
      experiences,
      projects,
    };
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      developerRepository:
        this.developerRepository.transactional(entityManager),
      developerProfileRepository:
        this.developerProfileRepository.transactional(entityManager),
      developerEducationRepository:
        this.developerEducationRepository.transactional(entityManager),
      developerCertificationRepository:
        this.developerCertificationRepository.transactional(entityManager),
      developerExperienceRepository:
        this.developerExperienceRepository.transactional(entityManager),
      developerProjectRepository:
        this.developerProjectRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
    };
  }
}
