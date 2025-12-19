import { TalentEntity } from 'src/entities/talent/talent.entity';

export const getProfileScore = (talent: TalentEntity) => {
  const { profile, experiences, projects, skills, resumes } = talent;
  let score = 0;
  if (profile) {
    if (profile.name) score += 10;
    if (profile.title) score += 5;
    if (profile.country) score += 10;
    if (profile.nationality) score += 10;
    if (profile.dob) score += 10;
    if (profile.about) score += 5;
  }
  if (experiences.length > 0) score += 20;
  if (projects.length > 0) score += 10;
  if (skills.length > 0) score += 10;
  if (resumes.length > 0) score += 10;

  return Math.min(score, 100);
};
