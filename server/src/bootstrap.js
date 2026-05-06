/**
 * @file Plugin bootstrap. Runs once after Strapi is ready and the plugin's
 * content-types are registered.
 *
 * Responsibilities:
 *   1. Register the six RBAC actions consumed by route policies.
 *   2. Seed the `excel-export-config` table from the legacy
 *      `config/plugins.js` block on first boot, so v1 → v2 upgrades are
 *      transparent for consumers like ccms.
 */
import {
  CONFIG_CT_UID,
  PLUGIN_DISPLAY_NAME,
  PLUGIN_ID,
  RBAC_ACTIONS,
  SETTINGS_CATEGORY,
} from './constants.js';
import { createLogger } from './utils/logger.js';

const ACTION_DEFINITIONS = [
  {
    section: 'plugins',
    uid: RBAC_ACTIONS.ACCESS,
    displayName: `Access the ${PLUGIN_DISPLAY_NAME} plugin`,
    pluginName: PLUGIN_ID,
  },
  {
    section: 'plugins',
    uid: RBAC_ACTIONS.EXPORT_RUN,
    displayName: 'Run an Excel export',
    pluginName: PLUGIN_ID,
  },
  {
    section: 'settings',
    category: SETTINGS_CATEGORY,
    uid: RBAC_ACTIONS.SETTINGS_READ,
    displayName: `Read ${PLUGIN_DISPLAY_NAME} configurations`,
    pluginName: PLUGIN_ID,
  },
  {
    section: 'settings',
    category: SETTINGS_CATEGORY,
    uid: RBAC_ACTIONS.SETTINGS_CREATE,
    displayName: `Create ${PLUGIN_DISPLAY_NAME} configurations`,
    pluginName: PLUGIN_ID,
  },
  {
    section: 'settings',
    category: SETTINGS_CATEGORY,
    uid: RBAC_ACTIONS.SETTINGS_UPDATE,
    displayName: `Update ${PLUGIN_DISPLAY_NAME} configurations`,
    pluginName: PLUGIN_ID,
  },
  {
    section: 'settings',
    category: SETTINGS_CATEGORY,
    uid: RBAC_ACTIONS.SETTINGS_DELETE,
    displayName: `Delete ${PLUGIN_DISPLAY_NAME} configurations`,
    pluginName: PLUGIN_ID,
  },
  {
    section: 'settings',
    category: SETTINGS_CATEGORY,
    uid: RBAC_ACTIONS.AUDIT_READ,
    displayName: `Read the ${PLUGIN_DISPLAY_NAME} audit log`,
    pluginName: PLUGIN_ID,
  },
];

/**
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 */
const registerRbacActions = async (strapi) => {
  await strapi.service('admin::permission').actionProvider.registerMany(ACTION_DEFINITIONS);
};

/**
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 * @returns {Promise<number>} number of seeded rows
 */
const seedFromLegacyConfig = async (strapi) => {
  const log = createLogger(strapi, { module: 'bootstrap.seeder' });
  const resolver = strapi.plugin(PLUGIN_ID).service('config-resolver');
  const candidates = await resolver.listMigrationCandidates();
  if (candidates.length === 0) return 0;

  for (const candidate of candidates) {
    await strapi.db.query(CONFIG_CT_UID).create({ data: candidate });
    log.info('config.seeded', { uid: candidate.uid });
  }

  log.warn('config.legacy.deprecation', {
    seededCount: candidates.length,
    message:
      'Legacy config/plugins.js entries were seeded into the excel-export-config content-type. ' +
      'Manage configurations via the admin UI from now on; the legacy block will be removed in v3.0.0.',
  });
  return candidates.length;
};

/**
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const bootstrap = async ({ strapi }) => {
  const log = createLogger(strapi, { module: 'bootstrap' });
  log.info('plugin.bootstrap.starting');
  await registerRbacActions(strapi);
  const seeded = await seedFromLegacyConfig(strapi);
  log.info('plugin.bootstrap.completed', { seeded });
};

export default bootstrap;
