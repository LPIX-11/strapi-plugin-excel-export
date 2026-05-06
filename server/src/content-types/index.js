/**
 * @file Content-type registry.
 *
 *   - excel-export-config — persistent per-collection export configuration
 *   - excel-export-audit  — append-only audit trail of every export run
 *
 * Both are hidden from CTB and Content Manager — managed exclusively via
 * the plugin's own admin UI and endpoints.
 */
import auditSchema from './excel-export-audit/schema.js';
import configLifecycles from './excel-export-config/lifecycles.js';
import configSchema from './excel-export-config/schema.js';

export default {
  'excel-export-config': { schema: configSchema, lifecycles: configLifecycles },
  'excel-export-audit': { schema: auditSchema },
};
