/**
 * @file Builds an ORM-compatible query object from a resolved config.
 * Pure function — no Strapi access. Easily unit-tested.
 */
import { DEFAULT_LOCALE, DEFAULT_ORDER_BY } from '../constants.js';

import { buildPopulate } from './relation-mapper.service.js';

/**
 * @typedef {Object} ResolvedConfig
 * @property {string[]} columns
 * @property {Record<string, unknown>} [relations]
 * @property {Record<string, unknown>} [filters]
 * @property {Record<string, 'asc' | 'desc'>} [orderBy]
 * @property {string | boolean} [locale]
 */

/**
 * @typedef {Object} QueryOptions
 * @property {number} [limit]
 * @property {number} [offset]
 */

/**
 * @typedef {Object} OrmQuery
 * @property {string[] | '*'} select
 * @property {Record<string, unknown>} populate
 * @property {Record<string, unknown>} where
 * @property {Record<string, 'asc' | 'desc'>} orderBy
 * @property {number} [limit]
 * @property {number} [offset]
 */

/**
 * Set of literal string values that explicitly mean "no locale filter".
 * Required because Strapi may coerce a host's `locale: false` (boolean)
 * into the string `"false"` when persisting through a `string`-typed
 * schema field. Treat those as opt-outs, not as a locale code.
 */
const FALSY_LOCALE_LITERALS = new Set(['', 'false', '0', 'no', 'off', 'null', 'undefined']);

/**
 * Resolves the config's locale field to either a real locale code (apply
 * `where.locale = <code>`) or `null` (no filter). Accepts:
 *   - boolean `false` / falsy literals → null
 *   - boolean `true` or string `'true'` → DEFAULT_LOCALE
 *   - any other non-empty string       → that string (assumed to be a locale)
 *
 * @param {string | boolean | undefined} value
 * @returns {string | null}
 */
const resolveLocaleCode = (value) => {
  if (value === true) return DEFAULT_LOCALE;
  if (value === false || value == null) return null;
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (FALSY_LOCALE_LITERALS.has(normalized)) return null;
  if (normalized === 'true') return DEFAULT_LOCALE;
  return value.trim();
};

/**
 * @param {ResolvedConfig} config
 * @returns {Record<string, unknown>}
 */
const buildWhereClause = (config) => {
  const where = config.filters ? { ...config.filters } : {};
  const locale = resolveLocaleCode(config.locale);
  if (!locale) return where;
  return { ...where, locale };
};

/**
 * @param {ResolvedConfig} config
 * @returns {string[] | '*'}
 */
const buildSelect = (config) =>
  Array.isArray(config.columns) && config.columns.length > 0 ? config.columns : '*';

/**
 * Builds the full query object passed to `strapi.db.query(uid).findMany`.
 *
 * @param {ResolvedConfig} config
 * @param {QueryOptions} [options]
 * @returns {OrmQuery}
 */
export const buildExportQuery = (config, options = {}) => {
  /** @type {OrmQuery} */
  const query = {
    select: buildSelect(config),
    populate: buildPopulate(config.relations),
    where: buildWhereClause(config),
    orderBy:
      config.orderBy && Object.keys(config.orderBy).length > 0
        ? config.orderBy
        : { ...DEFAULT_ORDER_BY },
  };

  if (typeof options.limit === 'number') query.limit = options.limit;
  if (typeof options.offset === 'number') query.offset = options.offset;

  return query;
};
