/**
 * @file Plugin-level config defaults & validator.
 *
 * Strapi reads `default` and `validator` from the export when loading plugin
 * config. Both are optional but required to follow the SDK contract.
 */

/**
 * Default plugin configuration. Merged with whatever the host app sets in
 * `config/plugins.js`. Phase 2 will resolve the actual config from the
 * `excel-export-config` content-type — these defaults are intentionally empty.
 *
 * @type {Record<string, unknown>}
 */
const defaultConfig = {};

/**
 * Validates the merged plugin configuration. Reserved for future use; no
 * fail-fast validation today since the canonical store is the content-type.
 *
 * @param {Record<string, unknown>} _config
 * @returns {void}
 */
const validator = (_config) => {
  // intentionally empty — see config-validator.service.js for content-type validation
};

export default { default: defaultConfig, validator };
