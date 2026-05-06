/**
 * @file Schema for the persistent audit log of Excel exports.
 *
 * One row per successful download. Hidden from CTB & Content Manager — read
 * via the plugin's own `/audit` admin endpoint.
 *
 * Sensitive fields are NOT recorded (request body content, query params other
 * than `uid`). The goal is operational traceability, not a content audit.
 */
const schema = {
  kind: 'collectionType',
  collectionName: 'excel_export_audit',
  info: {
    singularName: 'excel-export-audit',
    pluralName: 'excel-export-audits',
    displayName: 'Excel Export Audit',
    description: 'Operational audit trail of every Excel export run via the plugin.',
  },
  options: {
    draftAndPublish: false,
    comment: '',
  },
  pluginOptions: {
    'content-manager': { visible: false },
    'content-type-builder': { visible: false },
  },
  attributes: {
    uid: {
      type: 'string',
      required: true,
      configurable: false,
    },
    requestor: {
      type: 'string',
      configurable: false,
    },
    rowCount: {
      type: 'integer',
      configurable: false,
    },
    durationMs: {
      type: 'integer',
      configurable: false,
    },
    correlationId: {
      type: 'string',
      configurable: false,
    },
    success: {
      type: 'boolean',
      default: true,
      configurable: false,
    },
    errorCode: {
      type: 'string',
      configurable: false,
    },
  },
};

export default schema;
