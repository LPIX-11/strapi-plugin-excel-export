import { describe, expect, it } from '@jest/globals';

import { deepGet } from '../../src/utils/deep-get.js';

describe('deepGet', () => {
  it('returns the value at a deep path', () => {
    expect(deepGet({ a: { b: { c: 42 } } }, 'a.b.c')).toBe(42);
  });

  it('returns undefined for a missing leaf', () => {
    expect(deepGet({ a: { b: {} } }, 'a.b.c')).toBeUndefined();
  });

  it('returns undefined when an intermediate node is null', () => {
    expect(deepGet({ a: null }, 'a.b')).toBeUndefined();
  });

  it('returns undefined for a null/undefined source', () => {
    expect(deepGet(null, 'a')).toBeUndefined();
    expect(deepGet(undefined, 'a')).toBeUndefined();
  });

  it('returns undefined for an empty path', () => {
    expect(deepGet({ a: 1 }, '')).toBeUndefined();
  });

  it('handles single-segment paths', () => {
    expect(deepGet({ x: 'hello' }, 'x')).toBe('hello');
  });
});
