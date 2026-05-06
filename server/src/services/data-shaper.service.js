/**
 * @file Reshapes raw ORM rows into flat objects ready for the workbook layer.
 * Pure function — depends only on relation-mapper and deep-get.
 */
import { ARRAY_RELATION_JOINER } from '../constants.js';
import { deepGet } from '../utils/deep-get.js';

import { buildRelationDescriptors } from './relation-mapper.service.js';

/**
 * @typedef {import('./relation-mapper.service.js').RelationDescriptor} RelationDescriptor
 * @typedef {import('./query-builder.service.js').ResolvedConfig} ResolvedConfig
 */

/**
 * @param {Record<string, unknown>} row
 * @param {string[]} columns
 * @param {Record<string, unknown>} accumulator
 */
const copyScalarColumns = (row, columns, accumulator) => {
  for (const key of columns) {
    if (Object.hasOwn(row, key)) accumulator[key] = row[key];
  }
};

/**
 * Resolves a relation value to a flat cell value. Arrays are joined with
 * a single space; objects use deepGet on the inner path.
 *
 * @param {unknown} relationValue
 * @param {string} innerPath
 * @returns {unknown}
 */
const resolveRelationCell = (relationValue, innerPath) => {
  if (Array.isArray(relationValue)) {
    const values = relationValue
      .map((entry) => deepGet(entry, innerPath))
      .filter((v) => v != null && v !== '');
    return values.length === 0 ? null : values.join(ARRAY_RELATION_JOINER);
  }
  if (relationValue && typeof relationValue === 'object') {
    return deepGet(relationValue, innerPath) ?? null;
  }
  return null;
};

/**
 * @param {Record<string, unknown>} row
 * @param {RelationDescriptor[]} descriptors
 * @param {Record<string, unknown>} accumulator
 */
const fillRelationColumns = (row, descriptors, accumulator) => {
  for (const { flatKey, relationKey, innerPath } of descriptors) {
    if (!Object.hasOwn(row, relationKey)) {
      accumulator[flatKey] = null;
      continue;
    }
    accumulator[flatKey] = resolveRelationCell(row[relationKey], innerPath);
  }
};

/**
 * Shapes rows into the flat record structure consumed by the workbook builder.
 *
 * @param {Record<string, unknown>[]} rows
 * @param {ResolvedConfig} config
 * @returns {Record<string, unknown>[]}
 */
export const shapeRows = (rows, config) => {
  const columns = config.columns ?? [];
  const descriptors = buildRelationDescriptors(config.relations);

  return rows.map((row) => {
    /** @type {Record<string, unknown>} */
    const shaped = {};
    copyScalarColumns(row, columns, shaped);
    fillRelationColumns(row, descriptors, shaped);
    return shaped;
  });
};

/**
 * Builds the full ordered list of header keys for a config — scalar columns
 * first, then flattened relation keys.
 *
 * @param {ResolvedConfig} config
 * @returns {string[]}
 */
export const buildHeaders = (config) => {
  const descriptors = buildRelationDescriptors(config.relations);
  return [...(config.columns ?? []), ...descriptors.map((d) => d.flatKey)];
};
