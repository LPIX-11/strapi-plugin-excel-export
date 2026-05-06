/**
 * @file Lifecycle hooks for the excel-export-config content-type.
 *
 * Validation runs at the boundary so neither the controller nor a future
 * direct ORM caller can persist a malformed config. Delegates to the
 * config-validator service so the same logic powers HTTP and DB paths.
 */
import { createLogger } from '../../utils/logger.js';

/** @type {import('@strapi/database').LifecycleSubscriber} */
const lifecycles = {
  async beforeCreate(event) {
    runValidation(event, 'create');
  },
  async beforeUpdate(event) {
    runValidation(event, 'update');
  },
};

/**
 * Pulls the strapi instance from the running app, locates the validator,
 * and runs it against the incoming payload.
 *
 * @param {{ params: { data: Record<string, unknown> } }} event
 * @param {'create' | 'update'} operation
 * @returns {void}
 */
const runValidation = (event, operation) => {
  const data = event?.params?.data;
  if (!data) return;

  const strapi = globalThis.strapi;
  if (!strapi) return;

  const validator = strapi.plugin('strapi-plugin-excel-export').service('config-validator');
  if (!validator) return;

  const log = createLogger(strapi, { module: 'excel-export-config.lifecycles' });
  log.debug('config.validating', { operation, uid: data.uid });

  validator.assertValid(data);
};

export default lifecycles;
