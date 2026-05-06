/**
 * @file Safe deep-property accessor.
 *
 * Extracted from the original controller to be unit-testable and reusable
 * across services. Handles `null`/`undefined` at any depth.
 */

/** Path segment separator for dot-notation lookups. */
const PATH_SEPARATOR = '.';

/**
 * Reads a nested property from `source` using a dot-delimited path.
 *
 * @example
 *   deepGet({ a: { b: { c: 1 } } }, 'a.b.c')   // → 1
 *   deepGet({ a: null }, 'a.b')                // → undefined
 *   deepGet(undefined, 'a')                    // → undefined
 *
 * @param {unknown} source
 * @param {string}  path
 * @returns {unknown}
 */
export const deepGet = (source, path) => {
  if (!source || typeof source !== 'object' || !path) return undefined;

  const segments = path.split(PATH_SEPARATOR);
  let current = source;

  for (const segment of segments) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[segment];
  }

  return current;
};
