/**
 * @file CRUD controller for `excel-export-config` rows. Used by the
 * Settings → Excel Export admin UI (Phase 2). Phase 1b scaffolds the
 * endpoints so the contract is in place when the UI lands.
 */
import { CONFIG_CT_UID, HTTP_STATUS, PLUGIN_ID } from '../constants.js';
import { ConfigNotFoundError, DuplicateConfigError, toHttpError } from '../errors/index.js';
import { createLogger, newCorrelationId } from '../utils/logger.js';

/**
 * @param {import('koa').Context} ctx
 * @returns {string}
 */
const requireUidParam = (ctx) => {
  const uid = ctx?.params?.uid;
  if (!uid || typeof uid !== 'string')
    ctx.throw(HTTP_STATUS.BAD_REQUEST, 'Missing uid path parameter');
  return uid;
};

/* eslint-disable max-lines-per-function -- the factory composes 5 small CRUD
   handlers; each handler body is short, only the aggregate length is high. */
/**
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const plugin = strapi.plugin(PLUGIN_ID);
  const buildLog = (ctx) =>
    createLogger(strapi, {
      module: 'config.controller',
      correlationId: newCorrelationId(),
      requestor: ctx?.state?.user?.email ?? null,
    });

  const findByUid = (uid) => strapi.db.query(CONFIG_CT_UID).findOne({ where: { uid } });

  return {
    async list(ctx) {
      const log = buildLog(ctx);
      try {
        const resolver = plugin.service('config-resolver');
        ctx.body = { data: await resolver.listAll() };
      } catch (error) {
        log.error('config.list.failed', error);
        ctx.throw(toHttpError(error));
      }
    },

    async findOne(ctx) {
      const log = buildLog(ctx);
      try {
        const uid = requireUidParam(ctx);
        const resolver = plugin.service('config-resolver');
        ctx.body = { data: await resolver.resolveByUid(uid) };
      } catch (error) {
        log.error('config.findOne.failed', error);
        ctx.throw(toHttpError(error));
      }
    },

    async create(ctx) {
      const log = buildLog(ctx);
      try {
        const data = ctx.request?.body?.data ?? ctx.request?.body ?? {};
        plugin.service('config-validator').assertValid(data);
        const existing = await findByUid(data.uid);
        if (existing) throw new DuplicateConfigError(data.uid);
        const created = await strapi.db.query(CONFIG_CT_UID).create({ data });
        log.info('config.created', { uid: data.uid });
        ctx.body = { data: created };
      } catch (error) {
        log.error('config.create.failed', error);
        ctx.throw(toHttpError(error));
      }
    },

    async update(ctx) {
      const log = buildLog(ctx);
      try {
        const uid = requireUidParam(ctx);
        const data = ctx.request?.body?.data ?? ctx.request?.body ?? {};
        const existing = await findByUid(uid);
        if (!existing) throw new ConfigNotFoundError(uid);
        plugin.service('config-validator').assertValid({ ...existing, ...data, uid });
        const updated = await strapi.db
          .query(CONFIG_CT_UID)
          .update({ where: { id: existing.id }, data });
        log.info('config.updated', { uid });
        ctx.body = { data: updated };
      } catch (error) {
        log.error('config.update.failed', error);
        ctx.throw(toHttpError(error));
      }
    },

    async delete(ctx) {
      const log = buildLog(ctx);
      try {
        const uid = requireUidParam(ctx);
        const existing = await findByUid(uid);
        if (!existing) throw new ConfigNotFoundError(uid);
        await strapi.db.query(CONFIG_CT_UID).delete({ where: { id: existing.id } });
        log.info('config.deleted', { uid });
        ctx.body = { data: { uid, deleted: true } };
      } catch (error) {
        log.error('config.delete.failed', error);
        ctx.throw(toHttpError(error));
      }
    },
  };
};

/* eslint-enable max-lines-per-function */

export default factory;
