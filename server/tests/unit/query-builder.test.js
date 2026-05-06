import { describe, expect, it } from '@jest/globals';

import { buildExportQuery } from '../../src/services/query-builder.service.js';

describe('buildExportQuery', () => {
  it('uses "*" select when columns is empty', () => {
    const query = buildExportQuery({ columns: [] });
    expect(query.select).toBe('*');
  });

  it('uses provided columns array as select', () => {
    const query = buildExportQuery({ columns: ['id', 'name'] });
    expect(query.select).toEqual(['id', 'name']);
  });

  it('defaults orderBy to id desc', () => {
    const query = buildExportQuery({ columns: ['id'] });
    expect(query.orderBy).toEqual({ id: 'desc' });
  });

  it('honours an explicit orderBy', () => {
    const query = buildExportQuery({ columns: ['id'], orderBy: { createdAt: 'asc' } });
    expect(query.orderBy).toEqual({ createdAt: 'asc' });
  });

  it('omits limit/offset when not requested', () => {
    const query = buildExportQuery({ columns: ['id'] });
    expect(query.limit).toBeUndefined();
    expect(query.offset).toBeUndefined();
  });

  it('passes paging through when provided', () => {
    const query = buildExportQuery({ columns: ['id'] }, { limit: 25, offset: 50 });
    expect(query.limit).toBe(25);
    expect(query.offset).toBe(50);
  });

  it('adds locale: en when locale flag is true', () => {
    const query = buildExportQuery({ columns: ['id'], locale: true });
    expect(query.where).toEqual({ locale: 'en' });
  });

  it('uses the provided locale string', () => {
    const query = buildExportQuery({ columns: ['id'], locale: 'fr' });
    expect(query.where).toEqual({ locale: 'fr' });
  });

  it('skips locale filter when flag is empty/false', () => {
    expect(buildExportQuery({ columns: ['id'] }).where).toEqual({});
    expect(buildExportQuery({ columns: ['id'], locale: false }).where).toEqual({});
    expect(buildExportQuery({ columns: ['id'], locale: '' }).where).toEqual({});
  });

  it('skips locale filter for string falsy literals (Strapi coerced "false")', () => {
    expect(buildExportQuery({ columns: ['id'], locale: 'false' }).where).toEqual({});
    expect(buildExportQuery({ columns: ['id'], locale: 'FALSE' }).where).toEqual({});
    expect(buildExportQuery({ columns: ['id'], locale: '0' }).where).toEqual({});
    expect(buildExportQuery({ columns: ['id'], locale: 'no' }).where).toEqual({});
  });

  it('preserves user filters and merges locale on top', () => {
    const query = buildExportQuery({
      columns: ['id'],
      filters: { archived: false },
      locale: 'en',
    });
    expect(query.where).toEqual({ archived: false, locale: 'en' });
  });

  it('builds populate from relations tree', () => {
    const query = buildExportQuery({
      columns: ['id'],
      relations: { customer: { column: ['email'] } },
    });
    expect(query.populate).toEqual({ customer: true });
  });
});
