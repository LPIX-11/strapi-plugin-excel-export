/**
 * @file Plugin route composition. Strapi v5 plugins expose routes namespaced
 * by scope. We only use the `admin` scope — there is no public content-api
 * surface for this plugin, by design (security).
 */
import auditRoutes from './admin/audit.routes.js';
import configRoutes from './admin/config.routes.js';
import exportRoutes from './admin/export.routes.js';
import metaRoutes from './admin/meta.routes.js';

const adminRoutes = [...configRoutes, ...exportRoutes, ...metaRoutes, ...auditRoutes];

export default {
  admin: {
    type: 'admin',
    routes: adminRoutes,
  },
};
