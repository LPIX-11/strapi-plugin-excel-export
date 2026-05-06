import { describe, expect, it } from '@jest/globals';

import { PERMISSIONS } from '../src/permissions.js';

describe('PERMISSIONS', () => {
  it('mirrors every server RBAC action', () => {
    expect(Object.keys(PERMISSIONS).sort()).toEqual([
      'access',
      'auditRead',
      'exportRun',
      'settingsCreate',
      'settingsDelete',
      'settingsRead',
      'settingsUpdate',
    ]);
  });

  it('every entry uses the plugin namespace', () => {
    for (const spec of Object.values(PERMISSIONS)) {
      expect(spec).toHaveLength(1);
      expect(spec[0].action).toMatch(/^plugin::strapi-plugin-excel-export\./);
      expect(spec[0].subject).toBeNull();
    }
  });

  it('is frozen so callers cannot accidentally mutate it', () => {
    expect(Object.isFrozen(PERMISSIONS)).toBe(true);
  });
});
