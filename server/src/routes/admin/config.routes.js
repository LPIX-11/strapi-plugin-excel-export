/**
 * @file Settings CRUD routes for `excel-export-config` rows.
 * Each method is gated by its own RBAC action so admins can grant
 * fine-grained permissions (e.g. read-only viewer vs editor).
 */
import { RBAC_ACTION_FQNS } from '../../constants.js';

const policy = (action) => ({
  name: 'admin::hasPermissions',
  config: { actions: [action] },
});

const configRoutes = [
  {
    method: 'GET',
    path: '/configs',
    handler: 'config.list',
    config: { policies: [policy(RBAC_ACTION_FQNS.SETTINGS_READ)] },
  },
  {
    method: 'GET',
    path: '/configs/:uid',
    handler: 'config.findOne',
    config: { policies: [policy(RBAC_ACTION_FQNS.SETTINGS_READ)] },
  },
  {
    method: 'POST',
    path: '/configs',
    handler: 'config.create',
    config: { policies: [policy(RBAC_ACTION_FQNS.SETTINGS_CREATE)] },
  },
  {
    method: 'PUT',
    path: '/configs/:uid',
    handler: 'config.update',
    config: { policies: [policy(RBAC_ACTION_FQNS.SETTINGS_UPDATE)] },
  },
  {
    method: 'DELETE',
    path: '/configs/:uid',
    handler: 'config.delete',
    config: { policies: [policy(RBAC_ACTION_FQNS.SETTINGS_DELETE)] },
  },
];

export default configRoutes;
