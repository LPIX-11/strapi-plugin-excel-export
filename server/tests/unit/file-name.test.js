import { describe, expect, it } from '@jest/globals';

import { buildExportFileName } from '../../src/utils/file-name.js';

const fixedDate = new Date('2026-05-06T09:08:07Z');

describe('buildExportFileName', () => {
  it('falls back to export-{uid}-{datetime}.xlsx when no template is set', () => {
    const name = buildExportFileName(undefined, {
      uid: 'api::eshop-order.eshop-order',
      rowCount: 0,
      requestor: null,
      now: fixedDate,
    });
    expect(name).toMatch(
      /^export-api__eshop-order_eshop-order-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}-\d{2}\.xlsx$/
    );
  });

  it('expands {uid} {date} {time} {datetime} tokens', () => {
    const name = buildExportFileName('orders-{uid}-{date}-{time}', {
      uid: 'api::eshop-order.eshop-order',
      rowCount: 0,
      requestor: null,
      now: fixedDate,
    });
    expect(name).toMatch(
      /^orders-api__eshop-order_eshop-order-\d{2}-\d{2}-2026-\d{2}-\d{2}-\d{2}\.xlsx$/
    );
  });

  it('expands {rowCount}', () => {
    const name = buildExportFileName('orders-{rowCount}', {
      uid: 'x',
      rowCount: 42,
      requestor: null,
      now: fixedDate,
    });
    expect(name).toBe('orders-42.xlsx');
  });

  it('expands {requestor} as the email local-part, sanitised', () => {
    const name = buildExportFileName('by-{requestor}', {
      uid: 'x',
      rowCount: 0,
      requestor: 'mohamed.johnson@orange-sonatel.com',
      now: fixedDate,
    });
    expect(name).toBe('by-mohamed_johnson.xlsx');
  });

  it('keeps unknown tokens verbatim instead of erroring', () => {
    const name = buildExportFileName('weird-{nope}-{uid}', {
      uid: 'x',
      rowCount: 0,
      requestor: null,
      now: fixedDate,
    });
    expect(name).toBe('weird-{nope}-x.xlsx');
  });

  it('does not double-add the extension when the template already ends with .xlsx', () => {
    const name = buildExportFileName('orders-{uid}.xlsx', {
      uid: 'x',
      rowCount: 0,
      requestor: null,
      now: fixedDate,
    });
    expect(name).toBe('orders-x.xlsx');
  });
});
