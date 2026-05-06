import { describe, expect, it } from '@jest/globals';

import { RoleNotAllowedError } from '../../src/errors/index.js';
import {
  assertAllowed,
  extractRoleCodes,
  isAllowed,
} from '../../src/services/permissions.service.js';

describe('extractRoleCodes', () => {
  it('returns [] for missing user', () => {
    expect(extractRoleCodes(undefined)).toEqual([]);
    expect(extractRoleCodes({})).toEqual([]);
  });

  it('returns role codes from a user', () => {
    expect(extractRoleCodes({ roles: [{ code: 'admin' }, { code: 'editor' }] })).toEqual([
      'admin',
      'editor',
    ]);
  });

  it('skips entries without a string code', () => {
    expect(extractRoleCodes({ roles: [{ code: 'admin' }, { name: 'no-code' }] })).toEqual([
      'admin',
    ]);
  });
});

describe('isAllowed', () => {
  it('allows everyone when allowedRoles is empty', () => {
    expect(isAllowed({ uid: 'x', allowedRoles: [] }, ['anyone'])).toBe(true);
    expect(isAllowed({ uid: 'x' }, ['anyone'])).toBe(true);
  });

  it('allows callers whose role intersects allowedRoles', () => {
    expect(isAllowed({ uid: 'x', allowedRoles: ['admin'] }, ['admin', 'editor'])).toBe(true);
  });

  it('rejects callers without an overlapping role', () => {
    expect(isAllowed({ uid: 'x', allowedRoles: ['admin'] }, ['editor'])).toBe(false);
  });
});

describe('assertAllowed', () => {
  it('throws RoleNotAllowedError when caller is not allowed', () => {
    expect(() => assertAllowed({ uid: 'x', allowedRoles: ['admin'] }, ['viewer'])).toThrow(
      RoleNotAllowedError
    );
  });

  it('does not throw when caller is allowed', () => {
    expect(() => assertAllowed({ uid: 'x', allowedRoles: ['admin'] }, ['admin'])).not.toThrow();
  });
});
