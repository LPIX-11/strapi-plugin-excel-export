/**
 * @file Audit log routes. Read-only; gated by audit.read.
 */
import { RBAC_ACTION_FQNS } from '../../constants.js';

const requireAuditRead = {
  name: 'admin::hasPermissions',
  config: { actions: [RBAC_ACTION_FQNS.AUDIT_READ] },
};

const auditRoutes = [
  {
    method: 'GET',
    path: '/audit',
    handler: 'audit.list',
    config: { policies: [requireAuditRead] },
  },
];

export default auditRoutes;
