/**
 * @file Row-level RBAC layer on top of `admin::hasPermissions`.
 *
 * The route policy gates access to the *capability* (e.g. "can run an
 * export"). This service gates access to the *resource* — i.e. the
 * specific config row, via its `allowedRoles` whitelist.
 */
import { RoleNotAllowedError } from '../errors/index.js';

/**
 * @typedef {import('./config-resolver.service.js').CanonicalConfig} CanonicalConfig
 */

/**
 * Pulls the role codes from a Strapi admin user object.
 *
 * @param {{ roles?: { code: string }[] } | undefined} user
 * @returns {string[]}
 */
export const extractRoleCodes = (user) => {
  if (!user || !Array.isArray(user.roles)) return [];
  return user.roles.map((role) => role?.code).filter((code) => typeof code === 'string');
};

/**
 * @param {CanonicalConfig} config
 * @param {string[]} callerRoles
 * @returns {boolean}
 */
export const isAllowed = (config, callerRoles) => {
  const allowed = config.allowedRoles ?? [];
  if (allowed.length === 0) return true;
  return callerRoles.some((code) => allowed.includes(code));
};

/**
 * @param {CanonicalConfig} config
 * @param {string[]} callerRoles
 * @throws {RoleNotAllowedError}
 */
export const assertAllowed = (config, callerRoles) => {
  if (!isAllowed(config, callerRoles)) {
    throw new RoleNotAllowedError(config.uid, callerRoles);
  }
};

/**
 * Service factory.
 *
 * @returns {{
 *   extractRoleCodes: typeof extractRoleCodes,
 *   isAllowed: typeof isAllowed,
 *   assertAllowed: typeof assertAllowed,
 * }}
 */
const factory = () => ({ extractRoleCodes, isAllowed, assertAllowed });

export default factory;
