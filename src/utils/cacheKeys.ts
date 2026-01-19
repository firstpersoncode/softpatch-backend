/**
 * Centralized cache key generators for RequestContextService
 * All cache keys should be defined here to ensure consistency across the application
 */

/**
 * Generate cache key for token/session data
 */
export const tokenCacheKey = (ref: any): string => {
  return `token:${ref}`;
};

/**
 * Generate cache key for recruiter entity (with agency and company)
 */
export const recruiterEntityCacheKey = (ref: any): string => {
  return `recruiter:entity:${ref}`;
};

/**
 * Generate cache key for selected agency with membership
 */
export const recruiterAgencyCacheKey = (ref: any): string => {
  return `recruiter:agency:${ref}`;
};

/**
 * Generate cache key for selected company
 */
export const recruiterCompanyCacheKey = (ref: any): string => {
  return `recruiter:company:${ref}`;
};

export const talentEntityCacheKey = (ref: any): string => {
  return `talent:entity:${ref}`;
};
