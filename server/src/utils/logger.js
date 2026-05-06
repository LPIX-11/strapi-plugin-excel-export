/**
 * @file Local logger wrapper around `strapi.log`.
 *
 * STANDARDS.md mandates structured logs with correlation IDs and explicit
 * log levels. This wrapper enforces both *without* taking a logger
 * dependency — Strapi's host app owns the log pipeline (e.g. via
 * `strapi-plugin-juf-logger` in ccms), and the plugin must defer to it.
 *
 * Usage:
 *   import { createLogger } from '../utils/logger.js';
 *   const log = createLogger(strapi, { module: 'export.controller' });
 *   log.info('export.started', { uid, requestor });
 */
import { LOG_LEVELS, PLUGIN_ID } from '../constants.js';

/**
 * @typedef {Object} LogContext
 * @property {string} [module]         Logical module emitting the log.
 * @property {string} [correlationId]  Per-request correlation identifier.
 * @property {string} [requestor]      Admin user id, if applicable.
 */

/**
 * @typedef {Object} StrapiLike
 * @property {{ debug: Function, info: Function, warn: Function, error: Function }} log
 */

/** @type {Record<string, string>} */
const SAFE_LEVELS = LOG_LEVELS;

/**
 * Coerces an unknown value into a JSON-safe object — strips functions, prunes
 * undefined, surfaces Error.message and Error.stack so caught errors log usefully.
 *
 * @param {unknown} payload
 * @returns {Record<string, unknown>}
 */
const sanitizePayload = (payload) => {
  if (payload == null) return {};
  if (payload instanceof Error) {
    return { errorName: payload.name, errorMessage: payload.message, stack: payload.stack };
  }
  if (typeof payload !== 'object') return { value: payload };
  return Object.fromEntries(
    Object.entries(payload).filter(
      ([, value]) => value !== undefined && typeof value !== 'function'
    )
  );
};

/**
 * Builds the structured envelope captured for downstream tooling.
 *
 * @param {string} event
 * @param {Record<string, unknown>} payload
 * @param {LogContext} context
 * @returns {Record<string, unknown>}
 */
const buildEnvelope = (event, payload, context) => ({
  plugin: PLUGIN_ID,
  module: context.module ?? null,
  correlationId: context.correlationId ?? null,
  requestor: context.requestor ?? null,
  event,
  ...sanitizePayload(payload),
});

/**
 * Renders the envelope into a single readable log line. Structured fields
 * are appended as `key=value` tokens so they remain greppable while still
 * being friendly to host loggers that expect a string message.
 *
 * @param {Record<string, unknown>} envelope
 * @param {string} event
 * @returns {string}
 */
const formatLogLine = (envelope, event) => {
  const ignoredKeys = new Set(['plugin', 'event']);
  const tokens = Object.entries(envelope)
    .filter(([key, value]) => !ignoredKeys.has(key) && value !== null && value !== undefined)
    .map(([key, value]) => `${key}=${formatTokenValue(value)}`);
  const tail = tokens.length > 0 ? ` ${tokens.join(' ')}` : '';
  return `[${envelope.plugin}] ${event}${tail}`;
};

/** @param {unknown} value */
const formatTokenValue = (value) => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return '[unserializable]';
  }
};

/**
 * Creates a logger bound to a Strapi instance and an optional context.
 *
 * @param {StrapiLike} strapi
 * @param {LogContext} [context]
 * @returns {{
 *   debug: (event: string, payload?: unknown) => void,
 *   info:  (event: string, payload?: unknown) => void,
 *   warn:  (event: string, payload?: unknown) => void,
 *   error: (event: string, payload?: unknown) => void,
 *   child: (extraContext: LogContext) => ReturnType<typeof createLogger>,
 * }}
 */
export const createLogger = (strapi, context = {}) => {
  const emit = (level) => (event, payload) => {
    const envelope = buildEnvelope(event, payload, context);
    strapi.log[level](formatLogLine(envelope, event));
  };

  return {
    debug: emit(SAFE_LEVELS.DEBUG),
    info: emit(SAFE_LEVELS.INFO),
    warn: emit(SAFE_LEVELS.WARN),
    error: emit(SAFE_LEVELS.ERROR),
    child: (extraContext) => createLogger(strapi, { ...context, ...extraContext }),
  };
};

/**
 * Generates a short, URL-safe correlation ID. Not cryptographic — just for
 * tracing a single request end-to-end across logs.
 *
 * @returns {string}
 */
export const newCorrelationId = () => {
  const RADIX = 36;
  const TAIL_LENGTH = 9;
  return `eep-${Date.now().toString(RADIX)}-${Math.random()
    .toString(RADIX)
    .slice(2, 2 + TAIL_LENGTH)}`;
};
