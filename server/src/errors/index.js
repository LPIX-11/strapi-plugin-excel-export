/**
 * @file Public error API for the excel-export plugin.
 *
 * Two layers:
 *   1. Domain errors  — semantic, throwable from any service.
 *   2. HTTP factories — re-exported from ./http.js for the controller layer.
 *
 * Domain errors carry a `code` and optional `details`. They are *not* HTTP
 * errors by themselves; the controller layer translates them via the helpers
 * exported here.
 */
import { conflict, forbidden, internal, notFound, unprocessable } from './http.js';

/** Stable error codes — keep in sync with admin UI translations. */
export const ERROR_CODES = Object.freeze({
  CONFIG_NOT_FOUND: 'CONFIG_NOT_FOUND',
  CONFIG_INVALID: 'CONFIG_INVALID',
  CONFIG_DUPLICATE_UID: 'CONFIG_DUPLICATE_UID',
  CONTENT_TYPE_NOT_FOUND: 'CONTENT_TYPE_NOT_FOUND',
  ROLE_NOT_ALLOWED: 'ROLE_NOT_ALLOWED',
  EXPORT_FAILED: 'EXPORT_FAILED',
});

/**
 * Base class for all plugin domain errors. Carries a stable `code` and
 * arbitrary `details`. Never thrown directly — use a subclass.
 */
export class PluginError extends Error {
  /**
   * @param {string} message
   * @param {{ code: string, details?: unknown }} meta
   */
  constructor(message, meta) {
    super(message);
    this.name = this.constructor.name;
    this.code = meta.code;
    this.details = meta.details ?? null;
  }
}

/** No config exists for the requested UID. */
export class ConfigNotFoundError extends PluginError {
  /** @param {string} uid */
  constructor(uid) {
    super(`No Excel export configuration found for "${uid}"`, {
      code: ERROR_CODES.CONFIG_NOT_FOUND,
      details: { uid },
    });
  }
}

/** Config payload failed validation. */
export class InvalidConfigError extends PluginError {
  /**
   * @param {string} message
   * @param {unknown} [details]
   */
  constructor(message, details) {
    super(message, { code: ERROR_CODES.CONFIG_INVALID, details });
  }
}

/** Tried to create a config whose UID already exists. */
export class DuplicateConfigError extends PluginError {
  /** @param {string} uid */
  constructor(uid) {
    super(`A configuration already exists for "${uid}"`, {
      code: ERROR_CODES.CONFIG_DUPLICATE_UID,
      details: { uid },
    });
  }
}

/** The configured content-type doesn't exist in the running Strapi instance. */
export class ContentTypeNotFoundError extends PluginError {
  /** @param {string} uid */
  constructor(uid) {
    super(`Content-type "${uid}" does not exist`, {
      code: ERROR_CODES.CONTENT_TYPE_NOT_FOUND,
      details: { uid },
    });
  }
}

/** Caller's role is not in the config's allowedRoles whitelist. */
export class RoleNotAllowedError extends PluginError {
  /**
   * @param {string} uid
   * @param {string[]} callerRoles
   */
  constructor(uid, callerRoles) {
    super(`Role is not allowed to run export "${uid}"`, {
      code: ERROR_CODES.ROLE_NOT_ALLOWED,
      details: { uid, callerRoles },
    });
  }
}

/** A wrapped failure during workbook generation. */
export class ExportFailedError extends PluginError {
  /**
   * @param {string} uid
   * @param {Error} cause
   */
  constructor(uid, cause) {
    super(`Failed to generate Excel export for "${uid}"`, {
      code: ERROR_CODES.EXPORT_FAILED,
      details: { uid, cause: cause?.message },
    });
    this.cause = cause;
  }
}

/**
 * Translates a domain error into the matching HTTP error for controllers.
 *
 * @param {unknown} error
 * @returns {Error} An HTTP error compatible with Koa's `ctx.throw`.
 */
export const toHttpError = (error) => {
  if (error instanceof ConfigNotFoundError || error instanceof ContentTypeNotFoundError) {
    return notFound(error.message, { code: error.code, details: error.details });
  }
  if (error instanceof InvalidConfigError) {
    return unprocessable(error.message, { code: error.code, details: error.details });
  }
  if (error instanceof DuplicateConfigError) {
    return conflict(error.message, { code: error.code, details: error.details });
  }
  if (error instanceof RoleNotAllowedError) {
    return forbidden(error.message, { code: error.code, details: error.details });
  }
  if (error instanceof ExportFailedError) {
    return internal(error.message, { code: error.code, details: error.details });
  }
  return internal('Unexpected plugin error', {
    code: 'UNEXPECTED',
    details: error instanceof Error ? { message: error.message } : null,
  });
};

export * from './http.js';
