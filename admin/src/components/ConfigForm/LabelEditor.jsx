/**
 * @file Per-column label override input.
 *
 * Renders one row per workbook header (scalar columns + flat relation
 * keys). Each row shows the internal field key and an input for the
 * exported label. Empty inputs fall back to the auto-prettified default.
 */
import { Box, Field, Flex, TextInput, Typography } from '@strapi/design-system';
import { useIntl } from 'react-intl';

import { prettifyKey } from '../../utils/formatters.js';
import { getTranslation } from '../../utils/getTranslation.js';

/**
 * Builds the flat list of header keys for a config — scalar columns first,
 * then a dot-joined key per relation column. Mirrors the server's
 * `data-shaper.buildHeaders` so the form previews the exact set the
 * workbook will produce.
 *
 * @param {Object} formState
 * @returns {string[]}
 */
const buildHeaderList = (formState) => {
  const scalars = Array.isArray(formState.columns) ? formState.columns : [];
  const relations =
    formState.relations && typeof formState.relations === 'object' ? formState.relations : {};
  const relationKeys = collectRelationFlatKeys(relations);
  return [...scalars, ...relationKeys];
};

/**
 * @param {Record<string, unknown>} relations
 * @param {string} [parentKey]
 * @param {string} [innerPrefix]
 * @returns {string[]}
 */
const collectRelationFlatKeys = (relations, parentKey, innerPrefix = '') => {
  if (!relations || typeof relations !== 'object') return [];
  const out = [];
  for (const [key, node] of Object.entries(relations)) {
    if (parentKey === undefined) {
      out.push(...collectRelationFlatKeys(node?.relation ?? {}, key, ''));
      const cols = pickArray(node, ['columns', 'column']);
      for (const col of cols) {
        out.push(`${key}.${col}`);
      }
    } else {
      const nextPrefix = innerPrefix ? `${innerPrefix}.${key}` : key;
      const cols = pickArray(node, ['columns', 'column']);
      for (const col of cols) {
        out.push(`${parentKey}.${nextPrefix}.${col}`);
      }
      out.push(...collectRelationFlatKeys(node?.relation ?? {}, parentKey, nextPrefix));
    }
  }
  return out;
};

/**
 * @param {unknown} node
 * @param {string[]} keys
 * @returns {string[]}
 */
const pickArray = (node, keys) => {
  if (!node || typeof node !== 'object') return [];
  for (const key of keys) {
    const value = node[key];
    if (Array.isArray(value)) return value.filter((v) => typeof v === 'string');
    if (typeof value === 'string') return [value];
  }
  return [];
};

/**
 * @param {Object} props
 * @param {Object} props.formState
 * @param {Record<string, string>} props.value      Current labels map.
 * @param {(next: Record<string, string>) => void} props.onChange
 */
const LabelEditor = ({ formState, value, onChange }) => {
  const { formatMessage } = useIntl();
  const labels = value && typeof value === 'object' ? value : {};
  const headers = buildHeaderList(formState);

  const handleLabel = (key) => (event) => {
    const next = { ...labels };
    const text = event.target.value ?? '';
    if (text.trim().length === 0) delete next[key];
    else next[key] = text;
    onChange(next);
  };

  return (
    <Box>
      <Typography variant="delta" as="h3">
        {formatMessage({ id: getTranslation('settings.form.columnLabels.title') })}
      </Typography>
      <Box marginTop={1} marginBottom={3}>
        <Typography textColor="neutral600" variant="pi">
          {formatMessage({ id: getTranslation('settings.form.columnLabels.help') })}
        </Typography>
      </Box>

      {headers.length === 0 ? (
        <Box
          padding={4}
          background="neutral100"
          hasRadius
          style={{
            textAlign: 'center',
            borderStyle: 'dashed',
            borderWidth: '1px',
            borderColor: '#dcdce4',
          }}
        >
          <Typography textColor="neutral600" variant="omega">
            {formatMessage({ id: getTranslation('settings.form.columnLabels.empty') })}
          </Typography>
        </Box>
      ) : (
        <Flex direction="column" alignItems="flex-start" gap={2}>
          {headers.map((key) => (
            <Flex key={key} gap={3} alignItems="center">
              <Box flex="1">
                <Typography variant="omega" fontWeight="semiBold">
                  {key}
                </Typography>
                <Typography variant="pi" textColor="neutral500">
                  {formatMessage(
                    { id: getTranslation('settings.form.columnLabels.default') },
                    { name: prettifyKey(key) }
                  )}
                </Typography>
              </Box>
              <Box flex="1">
                <Field.Root id={`excel-export-label-${key}`} name={`label-${key}`}>
                  <TextInput
                    placeholder={prettifyKey(key)}
                    value={labels[key] ?? ''}
                    onChange={handleLabel(key)}
                  />
                </Field.Root>
              </Box>
            </Flex>
          ))}
        </Flex>
      )}
    </Box>
  );
};

export { LabelEditor };
