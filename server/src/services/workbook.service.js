/**
 * @file Wraps ExcelJS to produce a downloadable workbook buffer.
 *
 * Encapsulates every formatting decision so the controller never touches
 * ExcelJS directly. Easier to swap out the library later if needed.
 */
import ExcelJS from 'exceljs';

import { DEFAULT_COLUMN_WIDTH } from '../constants.js';

const HEADER_ROW_INDEX = 1;
const SHEET_NAME = 'Sheet 1';

/**
 * @typedef {Object} WorkbookInput
 * @property {string[]} headers  Internal keys used as cell keys.
 * @property {Record<string, unknown>[]} rows  Shaped data rows.
 * @property {Record<string, string>} [labels]  Optional override label per header key.
 */

/**
 * Converts an internal key like "shipping_infos.location.place" into a
 * human-friendly column header like "Shipping Infos Location Place".
 *
 * @param {string} key
 * @returns {string}
 */
const prettifyHeader = (key) =>
  key
    .replace(/\./g, '_')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/**
 * Resolves the header text for a key, preferring an explicit label override
 * and falling back to the prettified key.
 *
 * @param {string} key
 * @param {Record<string, string> | undefined} labels
 * @returns {string}
 */
const resolveHeader = (key, labels) => {
  const override = labels && typeof labels === 'object' ? labels[key] : undefined;
  if (typeof override === 'string' && override.trim().length > 0) return override.trim();
  return prettifyHeader(key);
};

/**
 * @param {ExcelJS.Worksheet} worksheet
 * @param {string[]} headers
 * @param {Record<string, string> | undefined} labels
 */
const configureColumns = (worksheet, headers, labels) => {
  worksheet.columns = headers.map((key) => ({
    header: resolveHeader(key, labels),
    key,
    width: DEFAULT_COLUMN_WIDTH,
  }));
  for (const column of worksheet.columns) {
    column.alignment = { wrapText: true };
  }
};

/**
 * @param {ExcelJS.Worksheet} worksheet
 * @param {Record<string, unknown>[]} rows
 */
const writeRows = (worksheet, rows) => {
  for (const row of rows) worksheet.addRow(row);
};

/**
 * @param {ExcelJS.Worksheet} worksheet
 */
const freezeHeaderRow = (worksheet) => {
  worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: HEADER_ROW_INDEX, topLeftCell: 'A1' }];
};

/**
 * Generates an .xlsx buffer from headers + rows. When `labels` is provided,
 * keys present in it use the override text as the column header; everything
 * else falls back to a prettified version of the key.
 *
 * @param {WorkbookInput} input
 * @returns {Promise<Buffer>}
 */
export const buildWorkbookBuffer = async ({ headers, rows, labels }) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(SHEET_NAME);

  configureColumns(worksheet, headers, labels);
  writeRows(worksheet, rows);
  freezeHeaderRow(worksheet);

  return workbook.xlsx.writeBuffer();
};
