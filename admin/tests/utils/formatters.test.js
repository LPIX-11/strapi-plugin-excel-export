import { describe, expect, it } from '@jest/globals';

import {
  buildExportFileName,
  formatTimestamp,
  prettifyKey,
  renderCellValue,
} from '../../src/utils/formatters.js';

describe('formatTimestamp', () => {
  it('returns DD-MM-YYYY-HH-mm-ss padded to two digits', () => {
    const result = formatTimestamp(new Date(Date.UTC(2026, 4, 6, 9, 8, 7)));
    // Local timezone affects values; just check shape/padding.
    expect(result).toMatch(/^\d{2}-\d{2}-\d{4}-\d{2}-\d{2}-\d{2}$/);
  });
});

describe('buildExportFileName', () => {
  it('replaces unsafe characters and appends a timestamp', () => {
    const fileName = buildExportFileName('api::eshop-order.eshop-order', new Date());
    expect(fileName).toMatch(
      /^export-api__eshop-order_eshop-order-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}-\d{2}\.xlsx$/
    );
  });
});

describe('prettifyKey', () => {
  it('title-cases snake_case words', () => {
    expect(prettifyKey('first_name')).toBe('First Name');
  });

  it('treats dots like underscores', () => {
    expect(prettifyKey('shipping_infos.location.place')).toBe('Shipping Infos Location Place');
  });

  it('drops empty segments from leading dots', () => {
    expect(prettifyKey('.first_name')).toBe('First Name');
  });
});

describe('renderCellValue', () => {
  it('returns an em-dash for null/undefined', () => {
    expect(renderCellValue(null)).toBe('—');
    expect(renderCellValue(undefined)).toBe('—');
  });

  it('JSON-stringifies plain objects', () => {
    expect(renderCellValue({ a: 1 })).toBe('{"a":1}');
  });

  it('coerces primitives via String()', () => {
    expect(renderCellValue(42)).toBe('42');
    expect(renderCellValue(true)).toBe('true');
  });
});
