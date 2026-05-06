/**
 * @file Tokenized file-name expansion for downloaded workbooks.
 *
 * Tokens supported (case-sensitive):
 *   {uid}       → sanitised content-type uid
 *   {date}      → DD-MM-YYYY (request time, host TZ)
 *   {time}      → HH-mm-ss
 *   {datetime}  → DD-MM-YYYY-HH-mm-ss
 *   {rowCount}  → number of rows in the export
 *   {requestor} → sanitised caller identity (email local-part)
 *
 * If no template is configured, falls back to `export-{uid}.xlsx`.
 */

const TIME_PAD_LENGTH = 2;
const SAFE_TOKEN_CHARS = /[^\w-]/g;
const TOKEN_PATTERN = /\{([a-zA-Z]+)\}/g;
const FILE_EXTENSION = '.xlsx';

/**
 * @typedef {Object} TemplateContext
 * @property {string} uid
 * @property {number} rowCount
 * @property {string | null} requestor
 * @property {Date} [now]
 */

/**
 * @param {number} value
 * @returns {string}
 */
const pad = (value) => value.toString().padStart(TIME_PAD_LENGTH, '0');

/**
 * @param {Date} date
 * @returns {{ date: string, time: string, datetime: string }}
 */
const formatDateParts = (date) => {
  const datePart = `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
  const timePart = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
  return { date: datePart, time: timePart, datetime: `${datePart}-${timePart}` };
};

/**
 * @param {string} value
 * @returns {string}
 */
const sanitize = (value) => (value ?? '').replace(SAFE_TOKEN_CHARS, '_');

/**
 * @param {TemplateContext} context
 * @returns {Record<string, string>}
 */
const buildTokens = (context) => {
  const now = context.now ?? new Date();
  const { date, time, datetime } = formatDateParts(now);
  const requestorLocal = (context.requestor ?? '').split('@')[0] ?? '';
  return {
    uid: sanitize(context.uid),
    date,
    time,
    datetime,
    rowCount: String(context.rowCount ?? 0),
    requestor: sanitize(requestorLocal),
  };
};

/**
 * @param {string | undefined} template
 * @param {TemplateContext} context
 * @returns {string}
 */
export const buildExportFileName = (template, context) => {
  const tokens = buildTokens(context);
  const base =
    typeof template === 'string' && template.trim().length > 0
      ? template.replace(TOKEN_PATTERN, (match, key) => tokens[key] ?? match)
      : `export-${tokens.uid}-${tokens.datetime}`;
  return base.endsWith(FILE_EXTENSION) ? base : `${base}${FILE_EXTENSION}`;
};
