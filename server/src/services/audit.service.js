/**
 * @file Audit-log writer. Captures one row per export attempt with
 * operational metadata (uid, requestor, row count, duration, correlation
 * id, success/error). No request bodies, no PII beyond the requestor's
 * email which is already in Strapi's own admin logs.
 */
import { AUDIT_CT_UID, AUDIT_DEFAULT_LIMIT, AUDIT_MAX_LIMIT } from '../constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * @typedef {Object} AuditEntry
 * @property {string} uid
 * @property {string | null} requestor
 * @property {number} rowCount
 * @property {number} durationMs
 * @property {string} correlationId
 * @property {boolean} success
 * @property {string | null} [errorCode]
 */

/**
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const log = createLogger(strapi, { module: 'audit.service' });

  /**
   * Records an audit entry. Failures here are swallowed — we never want a
   * failing audit write to break the actual export.
   *
   * @param {AuditEntry} entry
   * @returns {Promise<void>}
   */
  const record = async (entry) => {
    try {
      await strapi.db.query(AUDIT_CT_UID).create({ data: entry });
    } catch (cause) {
      log.warn('audit.write.failed', cause);
    }
  };

  /**
   * Lists audit rows newest-first.
   *
   * @param {{ limit?: number, offset?: number, uid?: string }} [options]
   * @returns {Promise<{ data: unknown[], count: number }>}
   */
  const list = async (options = {}) => {
    const limit = clampLimit(options.limit);
    const offset = Number.isFinite(options.offset) && options.offset >= 0 ? options.offset : 0;
    const where = options.uid ? { uid: options.uid } : {};

    const [data, count] = await Promise.all([
      strapi.db.query(AUDIT_CT_UID).findMany({
        where,
        orderBy: { createdAt: 'desc' },
        limit,
        offset,
      }),
      strapi.db.query(AUDIT_CT_UID).count({ where }),
    ]);

    return { data, count };
  };

  return { record, list };
};

/**
 * @param {unknown} value
 * @returns {number}
 */
const clampLimit = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return AUDIT_DEFAULT_LIMIT;
  return Math.min(numeric, AUDIT_MAX_LIMIT);
};

export default factory;
