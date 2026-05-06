import { describe, expect, it } from '@jest/globals';

import { InvalidConfigError } from '../../src/errors/index.js';
import { assertValid } from '../../src/services/config-validator.service.js';

describe('config-validator.assertValid', () => {
  const validConfig = {
    uid: 'api::eshop-order.eshop-order',
    columns: ['id', 'total'],
    relations: { customer: { column: ['email'] } },
  };

  it('accepts a minimal valid config', () => {
    expect(() => assertValid(validConfig)).not.toThrow();
  });

  it('rejects non-object payloads', () => {
    expect(() => assertValid(null)).toThrow(InvalidConfigError);
    expect(() => assertValid('foo')).toThrow(InvalidConfigError);
  });

  it('rejects missing or malformed uid', () => {
    expect(() => assertValid({ ...validConfig, uid: '' })).toThrow(InvalidConfigError);
    expect(() => assertValid({ ...validConfig, uid: 'not-a-uid' })).toThrow(InvalidConfigError);
  });

  it('accepts both api:: and plugin:: uids', () => {
    expect(() =>
      assertValid({ ...validConfig, uid: 'plugin::users-permissions.user' })
    ).not.toThrow();
  });

  it('rejects non-string columns', () => {
    expect(() => assertValid({ ...validConfig, columns: ['ok', 1] })).toThrow(InvalidConfigError);
  });

  it('rejects a fully empty config (no columns and no relations)', () => {
    expect(() => assertValid({ ...validConfig, columns: [], relations: {} })).toThrow(
      InvalidConfigError
    );
  });

  it('accepts empty columns when relations declare at least one branch', () => {
    expect(() =>
      assertValid({ ...validConfig, columns: [], relations: { customer: { column: ['email'] } } })
    ).not.toThrow();
  });

  it('rejects non-object relations', () => {
    expect(() => assertValid({ ...validConfig, relations: 'oops' })).toThrow(InvalidConfigError);
  });

  it('rejects relation depth beyond MAX_RELATION_DEPTH', () => {
    const tooDeep = {
      ...validConfig,
      relations: {
        a: {
          relation: {
            b: {
              relation: {
                c: { column: ['x'] },
              },
            },
          },
        },
      },
    };
    expect(() => assertValid(tooDeep)).toThrow(InvalidConfigError);
  });

  it('rejects non-array allowedRoles', () => {
    expect(() => assertValid({ ...validConfig, allowedRoles: 'admin' })).toThrow(
      InvalidConfigError
    );
  });

  it('rejects non-string allowedRoles entries', () => {
    expect(() => assertValid({ ...validConfig, allowedRoles: [1, 2] })).toThrow(InvalidConfigError);
  });

  it('accepts an empty allowedRoles array', () => {
    expect(() => assertValid({ ...validConfig, allowedRoles: [] })).not.toThrow();
  });
});
