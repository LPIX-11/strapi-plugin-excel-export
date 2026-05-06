/**
 * @file Tiny formatting helpers shared across admin pages.
 */

const TIME_PAD_LENGTH = 2;
const FILE_NAME_PREFIX = 'export';

const pad = (n) => n.toString().padStart(TIME_PAD_LENGTH, '0');

/**
 * @param {Date} date
 * @returns {string}
 */
export const formatTimestamp = (date) =>
  [
    pad(date.getDate()),
    pad(date.getMonth() + 1),
    date.getFullYear(),
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('-');

/**
 * Builds a human-friendly download filename from a content-type uid.
 *
 * @param {string} uid
 * @param {Date} [now]
 * @returns {string}
 */
export const buildExportFileName = (uid, now = new Date()) => {
  const safeUid = uid.replace(/[^\w-]/g, '_');
  return `${FILE_NAME_PREFIX}-${safeUid}-${formatTimestamp(now)}.xlsx`;
};

/**
 * Turns a snake-case / dot-notation key into a Title Case label.
 *
 * @param {string} key
 * @returns {string}
 */
export const prettifyKey = (key) =>
  key
    .replace(/\./g, '_')
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/**
 * @param {unknown} value
 * @returns {string}
 */
export const renderCellValue = (value) => {
  if (value == null) return '—';
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
};
