/**
 * @file HTTP error factories backed by `http-errors-plus`.
 *
 * Centralises the contract STANDARDS.md mandates:
 *   - Consistent shape: { success: false, error: { code, message, details } }
 *   - Proper HTTP status codes
 *   - Machine-readable codes for the consumer
 *
 * `http-errors-plus` exposes a `HttpError` class. We wrap it so the rest
 * of the plugin sees a single factory per status code.
 */
import { HttpError } from 'http-errors-plus';

import { HTTP_STATUS } from '../constants.js';

/**
 * @typedef {Object} ErrorMeta
 * @property {string}  code     Stable, machine-readable error code (UPPER_SNAKE).
 * @property {unknown} [details] Optional context (validation errors, ids, etc).
 */

/**
 * @param {number} status
 * @param {string} message
 * @param {ErrorMeta} meta
 * @returns {Error}
 */
const makeHttpError = (status, message, meta) => {
  const err = new HttpError(status, {
    code: meta.code,
    message,
    details: meta.details ?? null,
  });
  err.status = status;
  err.statusCode = status;
  err.expose = status < HTTP_STATUS.INTERNAL_SERVER_ERROR;
  return err;
};

/** 400 — caller sent something the plugin can't honour. */
export const badRequest = (message, meta) => makeHttpError(HTTP_STATUS.BAD_REQUEST, message, meta);

/** 401 — caller is not authenticated. */
export const unauthorized = (message, meta) =>
  makeHttpError(HTTP_STATUS.UNAUTHORIZED, message, meta);

/** 403 — caller is authenticated but lacks the required permission. */
export const forbidden = (message, meta) => makeHttpError(HTTP_STATUS.FORBIDDEN, message, meta);

/** 404 — config or content-type does not exist. */
export const notFound = (message, meta) => makeHttpError(HTTP_STATUS.NOT_FOUND, message, meta);

/** 409 — config UID already exists. */
export const conflict = (message, meta) => makeHttpError(HTTP_STATUS.CONFLICT, message, meta);

/** 422 — config payload failed validation. */
export const unprocessable = (message, meta) =>
  makeHttpError(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, meta);

/** 429 — caller exceeded the export rate limit. */
export const tooManyRequests = (message, meta) =>
  makeHttpError(HTTP_STATUS.TOO_MANY_REQUESTS, message, meta);

/** 500 — internal failure that should never escape to the user. */
export const internal = (message, meta) =>
  makeHttpError(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, meta);
