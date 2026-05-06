/**
 * @file Centralized constants for the excel-export plugin.
 *
 * Per Sonatel STANDARDS.md "no magic values" rule: every threshold, identifier,
 * MIME type, default, and configuration key lives here so it can be searched,
 * audited, and changed in one place.
 */

/** Plugin identifier — used as RBAC pluginName, route prefix, store key. */
export const PLUGIN_ID = 'strapi-plugin-excel-export';

/** Plugin display name shown in admin UI. */
export const PLUGIN_DISPLAY_NAME = 'Excel Export';

/** Strapi content-type UID for the persisted plugin configuration. */
export const CONFIG_CT_UID = `plugin::${PLUGIN_ID}.excel-export-config`;

/** Strapi content-type UID for the export audit trail. */
export const AUDIT_CT_UID = `plugin::${PLUGIN_ID}.excel-export-audit`;

/** Default page size for audit log listing. */
export const AUDIT_DEFAULT_LIMIT = 25;

/** Maximum page size for audit log listing. */
export const AUDIT_MAX_LIMIT = 200;

/**
 * RBAC action UIDs registered by the plugin.
 *
 * Section semantics:
 *   - `plugins`  → controls the menu link & runtime export operations.
 *   - `settings` → controls the settings page where configs are managed.
 */
export const RBAC_ACTIONS = Object.freeze({
  ACCESS: 'access',
  EXPORT_RUN: 'export.run',
  SETTINGS_READ: 'settings.read',
  SETTINGS_CREATE: 'settings.create',
  SETTINGS_UPDATE: 'settings.update',
  SETTINGS_DELETE: 'settings.delete',
  AUDIT_READ: 'audit.read',
});

/** Fully qualified action UIDs used in `admin::hasPermissions` policies. */
export const RBAC_ACTION_FQNS = Object.freeze(
  Object.fromEntries(
    Object.entries(RBAC_ACTIONS).map(([key, uid]) => [key, `plugin::${PLUGIN_ID}.${uid}`])
  )
);

/** Settings category — groups our settings page under "Excel Export" in the sidebar. */
export const SETTINGS_CATEGORY = 'excel-export';

/** XLSX MIME type — used on Content-Type header during download. */
export const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Default file name used when no `fileNameTemplate` is configured. */
export const DEFAULT_EXPORT_FILE_NAME = 'export.xlsx';

/** Default Excel column width applied to every header column. */
export const DEFAULT_COLUMN_WIDTH = 20;

/** Default page size for preview pagination. */
export const DEFAULT_PREVIEW_LIMIT = 10;

/** Maximum page size accepted for preview pagination. */
export const MAX_PREVIEW_LIMIT = 100;

/** Default locale applied when a config has `locale: true` but no value. */
export const DEFAULT_LOCALE = 'en';

/** Maximum supported relation nesting depth (matches ORM populate ceiling). */
export const MAX_RELATION_DEPTH = 2;

/** Joiner used when flattening array-relation values into a single cell. */
export const ARRAY_RELATION_JOINER = ' ';

/** Default sort applied to every export query. */
export const DEFAULT_ORDER_BY = Object.freeze({ id: 'desc' });

/** Log levels used by the local logger util — mirrors Pino/Strapi. */
export const LOG_LEVELS = Object.freeze({
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
});

/** HTTP status codes referenced by the error layer. */
export const HTTP_STATUS = Object.freeze({
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
});
