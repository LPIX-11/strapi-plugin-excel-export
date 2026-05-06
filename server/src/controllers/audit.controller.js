/**
 * @file Read-only controller exposing the export audit log.
 */
import { PLUGIN_ID } from '../constants.js';
import { toHttpError } from '../errors/index.js';
import { createLogger, newCorrelationId } from '../utils/logger.js';

/**
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const buildLog = (ctx) =>
    createLogger(strapi, {
      module: 'audit.controller',
      correlationId: newCorrelationId(),
      requestor: ctx?.state?.user?.email ?? null,
    });

  return {
    async list(ctx) {
      const log = buildLog(ctx);
      try {
        const audit = strapi.plugin(PLUGIN_ID).service('audit');
        const limit = Number(ctx.query?.limit);
        const offset = Number(ctx.query?.offset);
        const uid = typeof ctx.query?.uid === 'string' ? ctx.query.uid : undefined;
        const result = await audit.list({ limit, offset, uid });
        ctx.body = result;
      } catch (error) {
        log.error('audit.list.failed', error);
        throw toHttpError(error);
      }
    },
  };
};

export default factory;
