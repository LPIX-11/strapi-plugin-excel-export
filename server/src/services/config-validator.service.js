/**
 * @file Validates the shape of an Excel-export configuration.
 *
 * Pure function — does not read Strapi state. Throws InvalidConfigError on
 * any rule violation so callers (lifecycles, controllers) can surface it
 * via the standard error envelope.
 */
import { MAX_RELATION_DEPTH } from '../constants.js';
import { InvalidConfigError } from '../errors/index.js';

/** Strapi content-type UID pattern: api::xxx.xxx or plugin::xxx.xxx. */
const UID_PATTERN = /^(api|plugin)::[a-z0-9-]+\.[a-z0-9-]+$/;

/**
 * @param {unknown} value
 * @returns {value is string[]}
 */
const isStringArray = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0);

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isPlainObject = (value) =>
  value != null && typeof value === 'object' && !Array.isArray(value);

/**
 * @param {string} uid
 * @throws {InvalidConfigError}
 */
const assertValidUid = (uid) => {
  if (typeof uid !== 'string' || uid.length === 0) {
    throw new InvalidConfigError('uid is required and must be a non-empty string');
  }
  if (!UID_PATTERN.test(uid)) {
    throw new InvalidConfigError(
      `uid "${uid}" does not match expected pattern api::*.* or plugin::*.*`
    );
  }
};

/**
 * @param {unknown} columns
 * @throws {InvalidConfigError}
 */
const assertValidColumns = (columns) => {
  if (!isStringArray(columns)) {
    throw new InvalidConfigError('columns must be an array of non-empty strings');
  }
};

/**
 * Empty columns are only acceptable when at least one relation is configured —
 * otherwise the resulting workbook has no headers.
 *
 * @param {Record<string, unknown>} config
 * @throws {InvalidConfigError}
 */
const assertHasExportableFields = (config) => {
  const columns = Array.isArray(config.columns) ? config.columns : [];
  const relations = isPlainObject(config.relations) ? config.relations : {};
  if (columns.length === 0 && Object.keys(relations).length === 0) {
    throw new InvalidConfigError('config must declare at least one column or relation');
  }
};

/**
 * Recursively walks the relations tree to enforce depth and shape constraints.
 *
 * @param {unknown} node
 * @param {number} depth
 * @param {string} path
 * @throws {InvalidConfigError}
 */
const assertNodeShape = (node, depth, path) => {
  if (!isPlainObject(node)) {
    throw new InvalidConfigError(`relations.${path} must be a plain object`, { path });
  }
  if (depth > MAX_RELATION_DEPTH) {
    throw new InvalidConfigError(
      `relations.${path} exceeds maximum depth of ${MAX_RELATION_DEPTH}`,
      { path, depth }
    );
  }
};

/**
 * @param {Record<string, unknown>} node
 * @param {string} path
 * @throws {InvalidConfigError}
 */
const assertNodeColumns = (node, path) => {
  if (node.column !== undefined && !isStringArray([].concat(node.column))) {
    throw new InvalidConfigError(`relations.${path}.column must be a string or string[]`, { path });
  }
  if (node.columns !== undefined && !isStringArray(node.columns)) {
    throw new InvalidConfigError(`relations.${path}.columns must be a string[]`, { path });
  }
};

const assertValidRelationNode = (node, depth, path) => {
  assertNodeShape(node, depth, path);
  assertNodeColumns(node, path);

  if (node.relation === undefined) return;
  if (!isPlainObject(node.relation)) {
    throw new InvalidConfigError(`relations.${path}.relation must be a plain object`, { path });
  }
  for (const [key, child] of Object.entries(node.relation)) {
    assertValidRelationNode(child, depth + 1, path ? `${path}.${key}` : key);
  }
};

/**
 * @param {unknown} relations
 * @throws {InvalidConfigError}
 */
const assertValidRelations = (relations) => {
  if (relations === undefined || relations === null) return;
  if (!isPlainObject(relations)) {
    throw new InvalidConfigError('relations must be a plain object');
  }
  for (const [key, node] of Object.entries(relations)) {
    assertValidRelationNode(node, 1, key);
  }
};

/**
 * @param {unknown} columnLabels
 * @throws {InvalidConfigError}
 */
const assertValidColumnLabels = (columnLabels) => {
  if (columnLabels === undefined || columnLabels === null) return;
  if (!isPlainObject(columnLabels)) {
    throw new InvalidConfigError('columnLabels must be a plain object');
  }
  for (const [key, label] of Object.entries(columnLabels)) {
    if (typeof key !== 'string' || typeof label !== 'string') {
      throw new InvalidConfigError(
        `columnLabels entries must be string→string (offender: "${key}")`
      );
    }
  }
};

/**
 * @param {unknown} allowedRoles
 * @throws {InvalidConfigError}
 */
const assertValidAllowedRoles = (allowedRoles) => {
  if (allowedRoles === undefined || allowedRoles === null) return;
  if (!Array.isArray(allowedRoles)) {
    throw new InvalidConfigError('allowedRoles must be an array');
  }
  if (!allowedRoles.every((role) => typeof role === 'string')) {
    throw new InvalidConfigError('allowedRoles must contain only role-code strings');
  }
};

/**
 * Asserts the given config payload is valid. Throws on the first violation.
 *
 * @param {Record<string, unknown>} config
 * @throws {InvalidConfigError}
 */
export const assertValid = (config) => {
  if (!isPlainObject(config)) {
    throw new InvalidConfigError('config payload must be a plain object');
  }
  assertValidUid(/** @type {string} */ (config.uid));
  assertValidColumns(config.columns);
  assertValidColumnLabels(config.columnLabels);
  assertValidRelations(config.relations);
  assertHasExportableFields(config);
  assertValidAllowedRoles(config.allowedRoles);
};

/**
 * Strapi service factory. Wraps `assertValid` so it can be invoked via
 * `strapi.plugin(...).service('config-validator')`.
 *
 * @returns {{ assertValid: typeof assertValid }}
 */
const factory = () => ({ assertValid });

export default factory;
