/**
 * @file Controller registry. Names here must match the `handler:` strings
 * referenced by routes (e.g. `export.preview`, `config.list`).
 */
import auditController from './audit.controller.js';
import configController from './config.controller.js';
import exportController from './export.controller.js';
import metaController from './meta.controller.js';

export default {
  audit: auditController,
  export: exportController,
  config: configController,
  meta: metaController,
};
