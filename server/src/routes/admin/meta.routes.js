/**
 * @file Read-only metadata routes used by the Settings UI to populate
 * pickers (content-types, role codes). Gated by settings.read so any
 * settings viewer can populate the form, not just editors.
 */
import { RBAC_ACTION_FQNS } from '../../constants.js';

const requireSettingsRead = {
  name: 'admin::hasPermissions',
  config: { actions: [RBAC_ACTION_FQNS.SETTINGS_READ] },
};

const metaRoutes = [
  {
    method: 'GET',
    path: '/meta/content-types',
    handler: 'meta.listContentTypes',
    config: { policies: [requireSettingsRead] },
  },
  {
    method: 'GET',
    path: '/meta/roles',
    handler: 'meta.listRoles',
    config: { policies: [requireSettingsRead] },
  },
];

export default metaRoutes;
