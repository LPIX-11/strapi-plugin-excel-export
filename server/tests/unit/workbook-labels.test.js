import { describe, expect, it } from '@jest/globals';

import { buildWorkbookBuffer } from '../../src/services/workbook.service.js';

const importExcelJS = async () => (await import('exceljs')).default;

describe('buildWorkbookBuffer header labels', () => {
  it('uses prettified key when no label override is provided', async () => {
    const buffer = await buildWorkbookBuffer({
      headers: ['total_order'],
      rows: [{ total_order: 10 }],
    });
    const header = await readFirstHeader(buffer);
    expect(header).toBe('Total Order');
  });

  it('honours explicit label overrides', async () => {
    const buffer = await buildWorkbookBuffer({
      headers: ['total_order', 'customer.email'],
      rows: [{ total_order: 10, 'customer.email': 'a@b' }],
      labels: { total_order: 'Order Total', 'customer.email': 'Customer email' },
    });
    const headers = await readHeaders(buffer);
    expect(headers).toEqual(['Order Total', 'Customer email']);
  });

  it('falls back to prettified key when override is empty/whitespace', async () => {
    const buffer = await buildWorkbookBuffer({
      headers: ['total_order'],
      rows: [{ total_order: 1 }],
      labels: { total_order: '   ' },
    });
    const header = await readFirstHeader(buffer);
    expect(header).toBe('Total Order');
  });
});

const readFirstHeader = async (buffer) => (await readHeaders(buffer))[0];

const readHeaders = async (buffer) => {
  const ExcelJS = await importExcelJS();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  return sheet.getRow(1).values.filter((v) => v !== undefined && v !== null);
};
