/**
 * @file Export controller — thin orchestrator over the export pipeline.
 *
 * Strapi controllers are HTTP-shaped boundaries. All business logic lives in
 * services; the controller's job is to (1) validate query/body, (2) resolve
 * dependencies, (3) call the right service, (4) shape the HTTP response.
 */
import {
  DEFAULT_PREVIEW_LIMIT,
  HTTP_STATUS,
  MAX_PREVIEW_LIMIT,
  PLUGIN_ID,
  XLSX_MIME_TYPE,
} from '../constants.js';
import { toHttpError } from '../errors/index.js';
import { buildExportFileName } from '../utils/file-name.js';
import { createLogger, newCorrelationId } from '../utils/logger.js';

/**
 * @param {import('koa').Context} ctx
 * @returns {string}
 */
const requireUid = (ctx) => {
  const uid = /** @type {string | undefined} */ (ctx?.query?.uid);
  if (!uid || typeof uid !== 'string') {
    ctx.throw(HTTP_STATUS.BAD_REQUEST, 'Missing or invalid "uid" query parameter');
  }
  return uid;
};

/**
 * @param {import('koa').Context} ctx
 * @returns {{ limit: number, offset: number }}
 */
const parsePaging = (ctx) => {
  const rawLimit = Number(ctx.query?.limit);
  const rawOffset = Number(ctx.query?.offset);
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_PREVIEW_LIMIT)
      : DEFAULT_PREVIEW_LIMIT;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  return { limit, offset };
};

/* eslint-disable max-lines-per-function -- the factory composes the three
   controller handlers; each handler body is short, only the aggregate is long. */
/**
 * Service factory for the controller.
 *
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const plugin = strapi.plugin(PLUGIN_ID);

  const buildContext = (ctx) => ({
    correlationId: newCorrelationId(),
    requestor: ctx?.state?.user?.email ?? null,
  });

  const resolveAndAuthorize = async (uid, ctx) => {
    const resolver = plugin.service('config-resolver');
    const permissions = plugin.service('permissions');
    const config = await resolver.resolveByUid(uid);
    permissions.assertAllowed(config, permissions.extractRoleCodes(ctx?.state?.user));
    if (config.enabled === false) {
      ctx.throw(HTTP_STATUS.FORBIDDEN, `Export "${uid}" is disabled`);
    }
    return config;
  };

  return {
    /**
     * Lists the configs the caller is allowed to run, used to populate
     * the dropdown on the export page.
     */
    async dropdown(ctx) {
      const log = createLogger(strapi, { module: 'export.controller', ...buildContext(ctx) });
      try {
        const resolver = plugin.service('config-resolver');
        const permissions = plugin.service('permissions');
        const callerRoles = permissions.extractRoleCodes(ctx?.state?.user);
        const all = await resolver.listAll();
        const visible = all
          .filter((c) => c.enabled !== false && permissions.isAllowed(c, callerRoles))
          .map((c) => ({ label: c.label || c.uid, value: c.uid }))
          .sort((a, b) => a.label.localeCompare(b.label));
        ctx.body = { data: visible };
      } catch (error) {
        log.error('dropdown.failed', error);
        throw toHttpError(error);
      }
    },

    /** Returns paginated preview data. */
    async preview(ctx) {
      const context = buildContext(ctx);
      const log = createLogger(strapi, { module: 'export.controller', ...context });
      try {
        const uid = requireUid(ctx);
        const config = await resolveAndAuthorize(uid, ctx);
        const exportService = plugin.service('export');
        const result = await exportService.buildPreview(config, parsePaging(ctx), context);
        ctx.body = result;
      } catch (error) {
        log.error('preview.failed', error);
        throw toHttpError(error);
      }
    },

    /** Streams an .xlsx workbook back to the caller. */
    async download(ctx) {
      const context = buildContext(ctx);
      const log = createLogger(strapi, { module: 'export.controller', ...context });
      const audit = plugin.service('audit');
      const startedAt = Date.now();
      let resolvedUid = null;
      try {
        resolvedUid = requireUid(ctx);
        const config = await resolveAndAuthorize(resolvedUid, ctx);
        const exportService = plugin.service('export');
        const { buffer, rowCount } = await exportService.buildDownload(config, context);
        const fileName = buildExportFileName(config.fileNameTemplate, {
          uid: resolvedUid,
          rowCount,
          requestor: context.requestor,
        });
        ctx.set('Content-Type', XLSX_MIME_TYPE);
        ctx.set('Content-Disposition', `attachment; filename="${fileName}"`);
        ctx.body = buffer;
        await audit.record({
          uid: resolvedUid,
          requestor: context.requestor,
          rowCount,
          durationMs: Date.now() - startedAt,
          correlationId: context.correlationId,
          success: true,
          errorCode: null,
        });
      } catch (error) {
        log.error('download.failed', error);
        await audit.record({
          uid: resolvedUid ?? 'unknown',
          requestor: context.requestor,
          rowCount: 0,
          durationMs: Date.now() - startedAt,
          correlationId: context.correlationId,
          success: false,
          errorCode: error?.code ?? 'UNEXPECTED',
        });
        throw toHttpError(error);
      }
    },
  };
};

/* eslint-enable max-lines-per-function */

export default factory;
