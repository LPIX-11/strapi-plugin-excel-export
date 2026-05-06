/**
 * @file Read-only metadata endpoints used to populate selectors in the
 * Settings UI: list of content-types (with structured attribute info), and
 * the list of admin role codes.
 */
import { toHttpError } from '../errors/index.js';
import { createLogger, newCorrelationId } from '../utils/logger.js';

const SCALAR_ATTRIBUTE_TYPES = new Set([
  'string',
  'text',
  'richtext',
  'email',
  'password',
  'integer',
  'biginteger',
  'float',
  'decimal',
  'date',
  'time',
  'datetime',
  'timestamp',
  'boolean',
  'enumeration',
  'uid',
  'json',
]);

/**
 * @typedef {Object} AttributeDescriptor
 * @property {string} name        Attribute key on the content-type.
 * @property {string} type        Strapi attribute type.
 * @property {boolean} isScalar   True for primitive types selectable as columns.
 * @property {string} [target]    For relations: the target content-type UID.
 * @property {string} [relation]  For relations: cardinality (oneToOne, oneToMany, ...).
 */

/**
 * @typedef {Object} ContentTypeDescriptor
 * @property {string} uid
 * @property {string} label
 * @property {string} kind
 * @property {AttributeDescriptor[]} attributes
 */

/**
 * @param {string} key
 * @param {Record<string, unknown>} attribute
 * @returns {AttributeDescriptor}
 */
const describeAttribute = (key, attribute) => {
  const type = typeof attribute?.type === 'string' ? attribute.type : 'unknown';
  const descriptor = { name: key, type, isScalar: SCALAR_ATTRIBUTE_TYPES.has(type) };
  if (type === 'relation') {
    descriptor.target = typeof attribute.target === 'string' ? attribute.target : null;
    descriptor.relation = typeof attribute.relation === 'string' ? attribute.relation : null;
  }
  return descriptor;
};

/**
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 * @returns {ContentTypeDescriptor[]}
 */
const listContentTypes = (strapi) =>
  Object.entries(strapi.contentTypes ?? {})
    .filter(([uid]) => uid.startsWith('api::') || uid.startsWith('plugin::'))
    .map(([uid, ct]) => ({
      uid,
      label: ct?.info?.displayName || ct?.info?.singularName || uid,
      kind: ct?.kind ?? 'collectionType',
      attributes: Object.entries(ct?.attributes ?? {}).map(([key, attribute]) =>
        describeAttribute(key, attribute)
      ),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

/**
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 * @returns {Promise<Array<{ id: number, code: string, name: string }>>}
 */
const listRoles = async (strapi) => {
  const roles = await strapi.db.query('admin::role').findMany({
    select: ['id', 'code', 'name'],
    orderBy: { name: 'asc' },
  });
  return roles ?? [];
};

/**
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const buildLog = (ctx) =>
    createLogger(strapi, {
      module: 'meta.controller',
      correlationId: newCorrelationId(),
      requestor: ctx?.state?.user?.email ?? null,
    });

  return {
    async listContentTypes(ctx) {
      const log = buildLog(ctx);
      try {
        ctx.body = { data: listContentTypes(strapi) };
      } catch (error) {
        log.error('meta.contentTypes.failed', error);
        throw toHttpError(error);
      }
    },

    async listRoles(ctx) {
      const log = buildLog(ctx);
      try {
        ctx.body = { data: await listRoles(strapi) };
      } catch (error) {
        log.error('meta.roles.failed', error);
        throw toHttpError(error);
      }
    },
  };
};

export default factory;
