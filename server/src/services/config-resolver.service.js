/**
 * @file Resolves Excel-export configurations from any of three sources, in
 * priority order: DB content-type rows → `config/plugins.js` block →
 * legacy `excel.config` block. The DB always wins.
 */
import { CONFIG_CT_UID, PLUGIN_ID } from '../constants.js';
import { ConfigNotFoundError, ContentTypeNotFoundError } from '../errors/index.js';
import { createLogger } from '../utils/logger.js';

/**
 * @typedef {import('./query-builder.service.js').ResolvedConfig & {
 *   uid: string,
 *   label?: string,
 *   enabled?: boolean,
 *   allowedRoles?: string[],
 *   fileNameTemplate?: string,
 *   columnLabels?: Record<string, string>,
 * }} CanonicalConfig
 */

/** @param {unknown} value @param {string} fallback */
const stringOr = (value, fallback) => (typeof value === 'string' ? value : fallback);

/** @param {unknown} value */
const arrayOrEmpty = (value) => (Array.isArray(value) ? value : []);

/**
 * Normalises a relation node tree to the canonical form: only `columns`
 * (plural) is kept; legacy `column` (singular) is merged into `columns`.
 * Recurses through nested `relation` blocks.
 *
 * @param {unknown} relations
 * @returns {Record<string, unknown>}
 */
const normalizeRelations = (relations) => {
  if (!relations || typeof relations !== 'object' || Array.isArray(relations)) return {};
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const [key, node] of Object.entries(relations)) {
    out[key] = normalizeRelationNode(node);
  }
  return out;
};

/**
 * @param {unknown} node
 * @returns {Record<string, unknown>}
 */
const normalizeRelationNode = (node) => {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return {};
  const merged = { ...node };
  const fromColumn = Array.isArray(merged.column)
    ? merged.column
    : merged.column
      ? [merged.column]
      : [];
  const fromColumns = Array.isArray(merged.columns) ? merged.columns : [];
  const unique = [...new Set([...fromColumns, ...fromColumn])];
  if (unique.length > 0) merged.columns = unique;
  delete merged.column;
  if (merged.relation) merged.relation = normalizeRelations(merged.relation);
  return merged;
};

/**
 * Coerces a raw locale value (string from DB, possibly `"false"`/`"true"`
 * legacy literals, or boolean) into the canonical form the form/UI shows.
 *   - boolean true / 'true' → 'true' (UI: enabled)
 *   - boolean false / falsy literal / empty → '' (UI: disabled)
 *   - other non-empty string → kept as locale code
 *
 * @param {unknown} value
 * @returns {string}
 */
/**
 * Coerces a raw labels map into the canonical shape: only string→string
 * pairs survive. Empty/whitespace-only labels are dropped so the workbook
 * builder falls back to the prettified default.
 *
 * @param {unknown} value
 * @returns {Record<string, string>}
 */
const normalizeLabels = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  /** @type {Record<string, string>} */
  const out = {};
  for (const [key, label] of Object.entries(value)) {
    if (typeof key !== 'string' || typeof label !== 'string') continue;
    const trimmed = label.trim();
    if (trimmed.length === 0) continue;
    out[key] = trimmed;
  }
  return out;
};

const FALSY_LOCALE_LITERALS = new Set(['', 'false', '0', 'no', 'off', 'null', 'undefined']);
const normalizeLocale = (value) => {
  if (value === true) return 'true';
  if (value === false || value == null) return '';
  if (typeof value !== 'string') return '';
  const normalized = value.trim().toLowerCase();
  if (FALSY_LOCALE_LITERALS.has(normalized)) return '';
  if (normalized === 'true') return 'true';
  return value.trim();
};

/**
 * @param {Record<string, unknown>} legacy
 * @param {string} uid
 * @returns {CanonicalConfig | null}
 */
const fromLegacyEntry = (legacy, uid) => {
  if (!legacy || typeof legacy !== 'object') return null;
  return {
    uid,
    label: stringOr(legacy.label, uid),
    columns: arrayOrEmpty(legacy.columns),
    columnLabels: normalizeLabels(legacy.columnLabels),
    relations: normalizeRelations(legacy.relation ?? legacy.relations ?? {}),
    filters: legacy.filters ?? {},
    orderBy: legacy.orderBy ?? undefined,
    locale: normalizeLocale(legacy.locale),
    fileNameTemplate: stringOr(legacy.fileNameTemplate, ''),
    enabled: legacy.enabled !== false,
    allowedRoles: arrayOrEmpty(legacy.allowedRoles),
  };
};

/**
 * @param {Record<string, unknown>} row
 * @returns {CanonicalConfig}
 */
const fromDbRow = (row) => ({
  uid: /** @type {string} */ (row.uid),
  label: stringOr(row.label, /** @type {string} */ (row.uid)),
  columns: arrayOrEmpty(row.columns),
  columnLabels: normalizeLabels(row.columnLabels),
  relations: normalizeRelations(row.relations),
  filters: row.filters ?? {},
  orderBy: row.orderBy ?? undefined,
  locale: normalizeLocale(row.locale),
  fileNameTemplate: stringOr(row.fileNameTemplate, ''),
  enabled: row.enabled !== false,
  allowedRoles: arrayOrEmpty(row.allowedRoles),
});

/** @param {unknown} value */
const isPlainObject = (value) =>
  value != null && typeof value === 'object' && !Array.isArray(value);

/**
 * Strapi merges the user's `config:` block from `config/plugins.js` directly
 * onto `strapi.config['plugin::<name>']`. Older versions of this plugin
 * documented a wrapped shape (`{ config: { ... } }`); we accept both for
 * backwards compatibility.
 *
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 * @returns {Record<string, unknown>}
 */
const readPluginBlock = (strapi) => {
  const block = strapi.config.get(`plugin::${PLUGIN_ID}`);
  const unwrapped = unwrapConfigBlock(block);
  if (Object.keys(unwrapped).length > 0) return unwrapped;

  const legacy = strapi.config.get('excel');
  return unwrapConfigBlock(legacy);
};

/**
 * @param {unknown} block
 * @returns {Record<string, unknown>}
 */
const unwrapConfigBlock = (block) => {
  if (!isPlainObject(block)) return {};
  if (isPlainObject(block.config)) return block.config;
  return block;
};

/**
 * Service factory.
 *
 * @param {{ strapi: import('@strapi/strapi').Core.Strapi }} param0
 */
const factory = ({ strapi }) => {
  const log = createLogger(strapi, { module: 'config-resolver' });

  /**
   * @param {string} uid
   * @returns {Promise<CanonicalConfig | null>}
   */
  const findInDb = async (uid) => {
    const row = await strapi.db.query(CONFIG_CT_UID).findOne({ where: { uid } });
    return row ? fromDbRow(row) : null;
  };

  /**
   * @returns {Promise<CanonicalConfig[]>}
   */
  const listFromDb = async () => {
    const rows = await strapi.db.query(CONFIG_CT_UID).findMany({ orderBy: { label: 'asc' } });
    return rows.map(fromDbRow);
  };

  /**
   * @returns {CanonicalConfig[]}
   */
  const listFromLegacy = () => {
    const block = readPluginBlock(strapi);
    return Object.entries(block || {})
      .map(([uid, value]) => fromLegacyEntry(/** @type {any} */ (value), uid))
      .filter((entry) => entry !== null);
  };

  /**
   * Asserts the content-type referenced by a config still exists.
   *
   * @param {string} uid
   * @throws {ContentTypeNotFoundError}
   */
  const assertContentTypeExists = (uid) => {
    if (!strapi.contentType(uid)) throw new ContentTypeNotFoundError(uid);
  };

  /**
   * Looks up a single canonical config by UID. DB wins; legacy falls back.
   *
   * @param {string} uid
   * @returns {Promise<CanonicalConfig>}
   * @throws {ConfigNotFoundError}
   */
  const resolveByUid = async (uid) => {
    const dbConfig = await findInDb(uid);
    if (dbConfig) {
      assertContentTypeExists(dbConfig.uid);
      return dbConfig;
    }
    const legacy = listFromLegacy().find((entry) => entry.uid === uid);
    if (legacy) {
      assertContentTypeExists(legacy.uid);
      return legacy;
    }
    throw new ConfigNotFoundError(uid);
  };

  /**
   * Lists every canonical config, DB rows preferred over same-uid legacy.
   *
   * @returns {Promise<CanonicalConfig[]>}
   */
  const listAll = async () => {
    const dbConfigs = await listFromDb();
    const dbUids = new Set(dbConfigs.map((c) => c.uid));
    const legacyOnly = listFromLegacy().filter((c) => !dbUids.has(c.uid));
    return [...dbConfigs, ...legacyOnly];
  };

  /**
   * Lists configs that exist only in legacy and should be migrated to DB.
   * Used by the bootstrap seeder.
   *
   * @returns {Promise<CanonicalConfig[]>}
   */
  const listMigrationCandidates = async () => {
    const dbConfigs = await listFromDb();
    const dbUids = new Set(dbConfigs.map((c) => c.uid));
    const candidates = listFromLegacy().filter((c) => !dbUids.has(c.uid));
    if (candidates.length > 0) {
      log.info('config.migration.candidates', { count: candidates.length });
    }
    return candidates;
  };

  return { resolveByUid, listAll, listMigrationCandidates, fromDbRow, fromLegacyEntry };
};

export default factory;
