/**
 * @file Helper that turns a binary buffer into an in-browser download. Kept
 * separate so the ExportPage doesn't need to know about Blob / URL.createObjectURL
 * details (and so it can be unit-tested with a JSDOM stub).
 */

/**
 * @param {ArrayBuffer | Uint8Array} buffer
 * @param {string} fileName
 * @param {string} mimeType
 */
export const saveBlob = (buffer, fileName, mimeType) => {
  const blob = new Blob([buffer], { type: mimeType });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  window.URL.revokeObjectURL(link.href);
};
