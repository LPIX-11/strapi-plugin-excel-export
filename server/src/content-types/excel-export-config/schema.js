/**
 * @file Schema for the persistent Excel-export configuration.
 *
 * Hidden from CTB and Content Manager — the plugin's own admin UI is the
 * only legitimate way to read/write rows. Validation lives in
 * `lifecycles.js` and `services/config-validator.service.js`.
 */
const schema = {
  kind: 'collectionType',
  collectionName: 'excel_export_configs',
  info: {
    singularName: 'excel-export-config',
    pluralName: 'excel-export-configs',
    displayName: 'Excel Export Config',
    description:
      'Per-collection export configuration managed via the Excel Export plugin admin UI.',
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
      unique: true,
      configurable: false,
    },
    label: {
      type: 'string',
      configurable: false,
    },
    columns: {
      type: 'json',
      required: true,
      configurable: false,
    },
    columnLabels: {
      type: 'json',
      configurable: false,
    },
    relations: {
      type: 'json',
      configurable: false,
    },
    filters: {
      type: 'json',
      configurable: false,
    },
    orderBy: {
      type: 'json',
      configurable: false,
    },
    locale: {
      type: 'string',
      configurable: false,
    },
    fileNameTemplate: {
      type: 'string',
      configurable: false,
    },
    enabled: {
      type: 'boolean',
      default: true,
      configurable: false,
    },
    allowedRoles: {
      type: 'json',
      configurable: false,
    },
  },
};

export default schema;
