/**
 * @file Relation flattening — turns a nested relation tree into a flat list of
 * descriptors used by the query builder, the data shaper, and the workbook
 * header generator.
 *
 * Depth ceiling matches the ORM's `populate` capability (see MAX_RELATION_DEPTH).
 */
import { MAX_RELATION_DEPTH } from '../constants.js';

/**
 * @typedef {Object} RelationDescriptor
 * @property {string} flatKey     Dot-joined key e.g. "shipping_infos.location.place".
 * @property {string} relationKey Top-level relation name e.g. "shipping_infos".
 * @property {string} innerPath   Path inside the relation e.g. "location.place".
 */

/**
 * Coerces a relation node's `column`/`columns` into an array.
 *
 * @param {unknown} node
 * @returns {string[]}
 */
const extractColumnsArray = (node) => {
  if (!node || typeof node !== 'object') return [];
  const candidate = node.columns ?? node.column;
  if (!candidate) return [];
  if (Array.isArray(candidate)) return candidate;
  if (typeof candidate === 'string') return [candidate];
  return [];
};

/**
 * @typedef {Object} WalkContext
 * @property {string} relationKey
 * @property {string} innerPrefix
 * @property {RelationDescriptor[]} acc
 * @property {number} depth
 */

/**
 * Walks a relation node, accumulating descriptors. Stops at MAX_RELATION_DEPTH.
 *
 * @param {unknown} node
 * @param {WalkContext} context
 * @returns {RelationDescriptor[]}
 */
const walkRelationNode = (node, context) => {
  const { relationKey, innerPrefix, acc, depth } = context;
  if (!node || typeof node !== 'object' || depth > MAX_RELATION_DEPTH) return acc;

  collectColumnsAtNode(relationKey, node, innerPrefix, acc);

  for (const [key, value] of Object.entries(node)) {
    if (isReservedKey(key)) continue;
    if (!isWalkable(value)) continue;
    walkRelationNode(value, advanceWalk(context, key));
  }

  return acc;
};

/**
 * @param {WalkContext} context
 * @param {string} childKey
 * @returns {WalkContext}
 */
const advanceWalk = (context, childKey) => {
  if (childKey === 'relation') {
    // `relation` is a structural container, not a path segment — pass
    // through without consuming a depth slot.
    return context;
  }
  const { innerPrefix, depth } = context;
  return {
    ...context,
    innerPrefix: innerPrefix ? `${innerPrefix}.${childKey}` : childKey,
    depth: depth + 1,
  };
};

/** @param {string} key */
const isReservedKey = (key) => key === 'column' || key === 'columns';

/** @param {unknown} value */
const isWalkable = (value) => value != null && typeof value === 'object' && !Array.isArray(value);

/**
 * @param {string} relationKey
 * @param {Record<string, unknown>} node
 * @param {string} innerPrefix
 * @param {RelationDescriptor[]} acc
 */
const collectColumnsAtNode = (relationKey, node, innerPrefix, acc) => {
  const columns = extractColumnsArray(node);
  if (columns.length === 0) return;

  const base = innerPrefix ? `${innerPrefix}.` : '';
  for (const field of columns) {
    const innerPath = base + field;
    acc.push({ flatKey: `${relationKey}.${innerPath}`, relationKey, innerPath });
  }
};

/**
 * Builds the full set of relation descriptors for a config's `relations` tree.
 *
 * @param {Record<string, unknown> | undefined} relations
 * @returns {RelationDescriptor[]}
 */
export const buildRelationDescriptors = (relations) => {
  /** @type {RelationDescriptor[]} */
  const all = [];
  if (!relations) return all;

  for (const [relationKey, node] of Object.entries(relations)) {
    walkRelationNode(node, { relationKey, innerPrefix: '', acc: all, depth: 1 });
  }
  return all;
};

/**
 * Builds the ORM populate object from the relations tree. Top-level keys
 * become `populate: true` or `populate: { populate: { ... } }` for one
 * level of nesting (the ORM ceiling).
 *
 * @param {Record<string, unknown> | undefined} relations
 * @returns {Record<string, unknown>}
 */
export const buildPopulate = (relations) => {
  /** @type {Record<string, unknown>} */
  const populate = {};
  if (!relations) return populate;

  for (const [relationKey, node] of Object.entries(relations)) {
    populate[relationKey] = buildPopulateForNode(node);
  }
  return populate;
};

/**
 * @param {unknown} node
 * @returns {true | { populate: Record<string, true> }}
 */
const buildPopulateForNode = (node) => {
  const nested = node && typeof node === 'object' ? node.relation : null;
  if (!nested || typeof nested !== 'object') return true;

  const inner = Object.fromEntries(Object.keys(nested).map((key) => [key, true]));
  return { populate: inner };
};

/** Internal export for unit tests only. */
export const __testables = { walkRelationNode, extractColumnsArray };
