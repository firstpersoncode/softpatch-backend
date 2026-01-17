/**
 * Centralized cache key generators for RequestContextService
 * All cache keys should be defined here to ensure consistency across the application
 */

/**
 * Generate cache key for token/session data
 */
export const tokenCacheKey = (tokenId: number, role: string): string => {
  return `token:${tokenId}:${role}`;
};

/**
 * Generate cache key for recruiter entity (with agency and company)
 */
export const recruiterEntityCacheKey = (userId: number): string => {
  return `recruiter:entity:${userId}`;
};

/**
 * Generate cache key for selected agency with membership
 */
export const recruiterAgencyCacheKey = (
  agencyId: number,
  recruiterId: number,
): string => {
  return `recruiter:agency:${agencyId}:${recruiterId}`;
};

/**
 * Generate cache key for selected company
 */
export const recruiterCompanyCacheKey = (
  companyId: number,
  agencyId: number,
): string => {
  return `recruiter:company:${companyId}:${agencyId}`;
};
