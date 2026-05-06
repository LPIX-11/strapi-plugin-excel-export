/**
 * @file Row-level RBAC policy.
 *
 * Runs *after* `admin::hasPermissions` confirms the caller has the capability
 * (e.g. `export.run`). This policy then checks the per-row `allowedRoles`
 * whitelist on the requested config.
 *
 * Returns `true` to allow, `false` to reject (which Strapi turns into 403).
 *
 * IMPLEMENTATION NOTE: Strapi's `createPolicyContext` builds the context via
 * `Object.assign({...}, ctx)`. Koa's `ctx.query` is a *delegated getter* on
 * `ctx.request`, so it is NOT copied through `Object.assign`. We must read
 * from `policyCtx.request.query` (an own property) for the query string to
 * resolve.
 */
import { PLUGIN_ID } from '../constants.js';
import { ConfigNotFoundError } from '../errors/index.js';

/**
 * @param {import('koa').Context} policyCtx
 * @param {Record<string, unknown>} _config
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param2
 * @returns {Promise<boolean>}
 */
const isConfigAllowed = async (policyCtx, _config, { strapi }) => {
  const uid = readUidFromContext(policyCtx);
  if (!uid) return false;

  const plugin = strapi.plugin(PLUGIN_ID);
  const resolver = plugin.service('config-resolver');
  const permissions = plugin.service('permissions');

  try {
    const resolvedConfig = await resolver.resolveByUid(uid);
    if (resolvedConfig.enabled === false) return false;
    return permissions.isAllowed(
      resolvedConfig,
      permissions.extractRoleCodes(policyCtx?.state?.user)
    );
  } catch (error) {
    if (error instanceof ConfigNotFoundError) return false;
    throw error;
  }
};

/**
 * @param {import('koa').Context} policyCtx
 * @returns {string | null}
 */
const readUidFromContext = (policyCtx) => {
  const fromQuery =
    policyCtx?.query?.uid ?? policyCtx?.request?.query?.uid ?? policyCtx?.params?.uid;
  if (typeof fromQuery === 'string' && fromQuery.length > 0) return fromQuery;
  return null;
};

export default isConfigAllowed;
