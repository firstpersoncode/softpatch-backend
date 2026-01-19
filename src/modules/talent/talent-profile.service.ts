import { ForbiddenException, Injectable } from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { TalentProfileEntity } from 'src/entities/talent/talent_profile.entity';
import { TalentResumeEntity } from 'src/entities/talent/talent_resume.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { TalentExperienceEntity } from 'src/entities/talent/talent_experience.entity';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { In } from 'typeorm';
import { TalentProjectEntity } from 'src/entities/talent/talent_project.entity';
import { TalentSkillEntity } from 'src/entities/talent/talent_skill.entity';
import { TalentService } from './talent.service';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { format } from 'date-fns';
import { TokenEntity } from 'src/entities/token.entity';
import { talentEntityCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

export class ExperienceDto {
  id?: number;
  title: string;
  company: string;
  start_year: string;
  end_year: string;
  is_current: boolean;
  achievement: string;
  frameworks: FrameworkEntity[];
}

export class ProjectDto {
  id?: number;
  name: string;
  link: string;
  start_year: string;
  end_year: string;
  is_current: boolean;
  description: string;
  frameworks: FrameworkEntity[];
}

export class SkillDto {
  id?: number;
  frameworks: FrameworkEntity[];
  self_score: number;
}

export class ProfileDto {
  name: string;
  dob: string;
  country: string;
  title: string;
  nationality: string;
  about: string;
  experiences?: ExperienceDto[];
  projects?: ProjectDto[];
  skills?: SkillDto[];
}

@Injectable()
export class TalentProfileService {
  constructor(
    private readonly talentService: TalentService,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
    private readonly frameworkRepository: FrameworkRepository,
    private readonly cacheService: CacheService,
  ) {}

  async saveProfile(session: TokenEntity, profile: ProfileDto): Promise<void> {
    const talent = await this.talentService.getEntity(session);

    const currentProfile = talent.profile;
    const _profile = {
      name: profile.name,
      dob: profile.dob,
      country: profile.country,
      title: profile.title,
      nationality: profile.nationality,
      about: profile.about,
    };

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentProfileRepository =
        entityManager.getRepository(TalentProfileEntity);
      // const profileToUpdate = await talentProfileRepository.findOne({
      //   where: { id: currentProfile.id },
      // });

      if (!currentProfile) {
        await talentProfileRepository.save({
          ..._profile,
          talent,
        });
      } else {
        await talentProfileRepository.update(
          { id: currentProfile.id },
          _profile,
        );
      }

      if (profile.experiences && profile.experiences.length > 0) {
        const talentExperienceRepository = entityManager.getRepository(
          TalentExperienceEntity,
        );

        const newExperiences = profile.experiences.filter((exp) => !exp.id);
        const updatedExperiences = profile.experiences.filter((exp) => exp.id);
        const toBeDeletedExperiences = talent.experiences.filter(
          (exp) => !updatedExperiences.map((e) => e.id).includes(exp.id),
        );

        await this._saveData(
          {
            talent,
            inserts: newExperiences,
            updates: updatedExperiences,
            deletes: toBeDeletedExperiences,
          },
          talentExperienceRepository,
          this._experience,
        );
      }

      if (profile.projects && profile.projects.length > 0) {
        const talentProjectRepository =
          entityManager.getRepository(TalentProjectEntity);

        const newProjects = profile.projects.filter((proj) => !proj.id);
        const updatedProjects = profile.projects.filter((proj) => proj.id);
        const toBeDeletedProjects = talent.projects.filter(
          (proj) => !updatedProjects.map((e) => e.id).includes(proj.id),
        );

        await this._saveData(
          {
            talent,
            inserts: newProjects,
            updates: updatedProjects,
            deletes: toBeDeletedProjects,
          },
          talentProjectRepository,
          this._project,
        );
      }

      if (profile.skills && profile.skills.length > 0) {
        const talentSkillRepository =
          entityManager.getRepository(TalentSkillEntity);

        const newSkills = profile.skills.filter((skill) => !skill.id);
        const updatedSkills = profile.skills.filter((skill) => skill.id);
        const toBeDeletedSkills = talent.skills.filter(
          (skill) => !updatedSkills.map((e) => e.id).includes(skill.id),
        );

        await this._saveData(
          {
            talent,
            inserts: newSkills,
            updates: updatedSkills,
            deletes: toBeDeletedSkills,
          },
          talentSkillRepository,
          this._skill,
        );
      }

      const talentCacheKey = talentEntityCacheKey(session.user.id);
      this.cacheService.invalidate(talentCacheKey);
    });
  }

  async uploadResume(session: TokenEntity, file: any): Promise<void> {
    if (!file) {
      throw new ForbiddenException('No file provided.');
    }

    const talent = await this.talentService.getEntity(session);

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentResumeRepository =
        entityManager.getRepository(TalentResumeEntity);

      try {
        const filename = `${format(new Date(), 'dd-MMM-yyyy')}_${talent.profile?.name?.split(' ').join('_') || session.user.email.split('@')[0].replace(/\./g, '_')}_Resume`;
        file.originalname = filename;

        const fileLocation = await this.s3UploaderService.uploadFile(file);

        // in case we have duplicates, remove them first
        await talentResumeRepository.delete({
          name: file.originalname,
          talent: { id: talent.id },
        });

        await talentResumeRepository.save({
          name: file.originalname,
          location: fileLocation,
          talent,
        });

        const talentCacheKey = talentEntityCacheKey(session.user.id);
        this.cacheService.invalidate(talentCacheKey);
      } catch (err) {
        console.error(err);
      }
    });
  }

  async saveExperiences(
    session: TokenEntity,
    experiences: ExperienceDto[],
  ): Promise<void> {
    if (!experiences || experiences.length === 0) {
      throw new ForbiddenException('No experiences provided.');
    }

    const talent = await this.talentService.getEntity(session);

    const newExperiences = experiences.filter((exp) => !exp.id);
    const updatedExperiences = experiences.filter((exp) => exp.id);
    const toBeDeletedExperiences = talent.experiences.filter(
      (exp) => !updatedExperiences.map((e) => e.id).includes(exp.id),
    );

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentExperienceRepository = entityManager.getRepository(
        TalentExperienceEntity,
      );

      await this._saveData(
        {
          talent,
          inserts: newExperiences,
          updates: updatedExperiences,
          deletes: toBeDeletedExperiences,
        },
        talentExperienceRepository,
        this._experience,
      );

      const talentCacheKey = talentEntityCacheKey(session.user.id);
      this.cacheService.invalidate(talentCacheKey);
    });
  }

  async saveProjects(
    session: TokenEntity,
    projects: ProjectDto[],
  ): Promise<void> {
    if (!projects || projects.length === 0) {
      throw new ForbiddenException('No projects provided.');
    }

    const talent = await this.talentService.getEntity(session);

    const newProjects = projects.filter((proj) => !proj.id);
    const updatedProjects = projects.filter((proj) => proj.id);
    const toBeDeletedProjects = talent.projects.filter(
      (proj) => !updatedProjects.map((e) => e.id).includes(proj.id),
    );

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentProjectRepository =
        entityManager.getRepository(TalentProjectEntity);

      await this._saveData(
        {
          talent,
          inserts: newProjects,
          updates: updatedProjects,
          deletes: toBeDeletedProjects,
        },
        talentProjectRepository,
        this._project,
      );

      const talentCacheKey = talentEntityCacheKey(session.user.id);
      this.cacheService.invalidate(talentCacheKey);
    });
  }

  async saveSkills(session: TokenEntity, skills: SkillDto[]): Promise<void> {
    if (!skills || skills.length === 0) {
      throw new ForbiddenException('No skills provided.');
    }

    const talent = await this.talentService.getEntity(session);

    const newSkills = skills.filter((skill) => !skill.id);
    const updatedSkills = skills.filter((skill) => skill.id);
    const toBeDeletedSkills = talent.skills.filter(
      (skill) => !updatedSkills.map((e) => e.id).includes(skill.id),
    );

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentSkillRepository =
        entityManager.getRepository(TalentSkillEntity);

      await this._saveData(
        {
          talent,
          inserts: newSkills,
          updates: updatedSkills,
          deletes: toBeDeletedSkills,
        },
        talentSkillRepository,
        this._skill,
      );

      const talentCacheKey = talentEntityCacheKey(session.user.id);
      this.cacheService.invalidate(talentCacheKey);
    });
  }

  private async _saveData(
    data: {
      talent: TalentEntity;
      inserts: any[];
      updates: any[];
      deletes: any[];
    },
    repository: any,
    generator: (row: any) => any,
  ) {
    const { talent, inserts, updates, deletes } = data;

    if (inserts.length > 0) {
      for (const row of inserts) {
        const frameworks = row.frameworks || [row.framework] || [];
        const selectedFrameworks = await this.frameworkRepository.find({
          where: { id: In(frameworks.map((fw) => fw.id)) },
        });

        await repository.save({
          ...generator(row),
          frameworks: selectedFrameworks,
          talent,
        });
      }
    }

    if (updates.length > 0) {
      for (const row of updates) {
        const frameworks = row.frameworks || [row.framework] || [];
        const selectedFrameworks = await this.frameworkRepository.find({
          where: { id: In(frameworks.map((fw) => fw.id)) },
        });

        await repository.save({
          id: row.id,
          ...generator(row),
          frameworks: selectedFrameworks,
        });
      }
    }

    if (deletes.length > 0) {
      for (const row of deletes) {
        await repository.delete({ id: row.id });
      }
    }
  }

  private _experience(exp: ExperienceDto) {
    return {
      title: exp.title,
      company: exp.company,
      start_year: exp.start_year,
      end_year: exp.end_year,
      is_current: exp.is_current,
      achievement: exp.achievement,
    };
  }

  private _project(proj: ProjectDto) {
    return {
      name: proj.name,
      link: proj.link,
      start_year: proj.start_year,
      end_year: proj.end_year,
      is_current: proj.is_current,
      description: proj.description,
    };
  }

  private _skill(skill: SkillDto) {
    return {
      self_score: skill.self_score,
    };
  }
}
