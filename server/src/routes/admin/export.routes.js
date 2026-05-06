/**
 * @file Export-runtime routes (run + preview + list).
 * Mounted under the admin scope; gated by `export.run` capability and a
 * row-level `is-config-allowed` policy.
 *
 * The v1 legacy paths (`/get/dropdown/values`, `/get/table/data`,
 * `/download/excel`) were removed in v3.0.0. Consumers must call
 * `/export/configs`, `/export/preview`, `/export/download` instead.
 */
import { PLUGIN_ID, RBAC_ACTION_FQNS } from '../../constants.js';

const ROW_LEVEL_POLICY = `plugin::${PLUGIN_ID}.is-config-allowed`;

const requireExportRun = {
  name: 'admin::hasPermissions',
  config: { actions: [RBAC_ACTION_FQNS.EXPORT_RUN] },
};

const exportRoutes = [
  {
    method: 'GET',
    path: '/export/configs',
    handler: 'export.dropdown',
    config: { policies: [requireExportRun] },
  },
  {
    method: 'GET',
    path: '/export/preview',
    handler: 'export.preview',
    config: { policies: [requireExportRun, ROW_LEVEL_POLICY] },
  },
  {
    method: 'GET',
    path: '/export/download',
    handler: 'export.download',
    config: { policies: [requireExportRun, ROW_LEVEL_POLICY] },
  },
];

export default exportRoutes;
