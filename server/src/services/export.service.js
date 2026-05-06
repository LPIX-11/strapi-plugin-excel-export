/**
 * @file Orchestrator — composes the export pipeline end-to-end.
 *
 * Consumes the resolver, validator, query-builder, data-shaper, and
 * workbook services. Owns no business logic of its own; pure plumbing.
 */
import { ExportFailedError } from '../errors/index.js';
import { createLogger } from '../utils/logger.js';

import { buildHeaders, shapeRows } from './data-shaper.service.js';
import { buildExportQuery } from './query-builder.service.js';
import { buildWorkbookBuffer } from './workbook.service.js';

/**
 * @typedef {import('./config-resolver.service.js').CanonicalConfig} CanonicalConfig
 */

/**
 * @typedef {Object} PreviewResult
 * @property {Record<string, unknown>[]} data
 * @property {number} count
 * @property {string[]} columns
 */

/**
 * @typedef {Object} ExportContext
 * @property {string} correlationId
 * @property {string} [requestor]
 */

/**
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 * @param {CanonicalConfig} config
 * @param {{ limit?: number, offset?: number }} options
 */
const runQuery = async (strapi, config, options) => {
  const query = buildExportQuery(config, options);
  const [rows, count] = await Promise.all([
    strapi.db.query(config.uid).findMany(query),
    strapi.db.query(config.uid).count({ where: query.where }),
  ]);
  return { rows, count };
};

/**
 * Service factory.
 *
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  /**
   * Returns paginated preview data + headers.
   *
   * @param {CanonicalConfig} config
   * @param {{ limit?: number, offset?: number }} options
   * @param {ExportContext} context
   * @returns {Promise<PreviewResult>}
   */
  const buildPreview = async (config, options, context) => {
    const log = createLogger(strapi, { module: 'export.service', ...context });
    log.debug('preview.starting', { uid: config.uid, options });
    const { rows, count } = await runQuery(strapi, config, options);
    return {
      data: shapeRows(rows, config),
      count,
      columns: buildHeaders(config),
    };
  };

  /**
   * Generates a full workbook buffer for the given config.
   *
   * @param {CanonicalConfig} config
   * @param {ExportContext} context
   * @returns {Promise<{ buffer: Buffer, rowCount: number }>}
   */
  const buildDownload = async (config, context) => {
    const log = createLogger(strapi, { module: 'export.service', ...context });
    log.info('download.starting', { uid: config.uid });
    try {
      const { rows } = await runQuery(strapi, config, {});
      const shaped = shapeRows(rows, config);
      const headers = buildHeaders(config);
      const buffer = await buildWorkbookBuffer({
        headers,
        rows: shaped,
        labels: config.columnLabels,
      });
      log.info('download.completed', { uid: config.uid, rowCount: rows.length });
      return { buffer, rowCount: rows.length };
    } catch (cause) {
      log.error('download.failed', cause);
      throw new ExportFailedError(config.uid, cause);
    }
  };

  return { buildPreview, buildDownload };
};

export default factory;
