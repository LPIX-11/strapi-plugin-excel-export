/**
 * @file Service registry. Each entry is a factory `({ strapi }) => instance`
 * resolved by `strapi.plugin(PLUGIN_ID).service(name)`.
 */
import audit from './audit.service.js';
import configResolver from './config-resolver.service.js';
import configValidator from './config-validator.service.js';
import exportService from './export.service.js';
import permissions from './permissions.service.js';

export default {
  audit,
  'config-resolver': configResolver,
  'config-validator': configValidator,
  permissions,
  export: exportService,
};
