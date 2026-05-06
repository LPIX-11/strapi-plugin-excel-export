/**
 * @file Recursive selector for the relation tree.
 *
 * The state shape mirrors what the server consumes:
 *
 *   {
 *     payment:        { columns: ['provider'] },
 *     shipping_infos: { relation: { location: { columns: ['place'] } } }
 *   }
 *
 * Depth is capped by MAX_RELATION_DEPTH (mirrors the server constant).
 * The component knows how to look up the schema of a relation's target so
 * the user picks columns from a known list rather than typing names.
 *
 * UX notes:
 *   - Each relation shows as a bordered card with a coloured arrow showing
 *     `name → target.uid`.
 *   - Sub-relations are visually indented with a left accent bar so the
 *     nesting depth is obvious.
 *   - The "Add relation" picker sits at the top of the section and reduces
 *     to two clicks (pick → confirmed automatically) when the user picks
 *     a value from the inline SingleSelect.
 *   - Each card carries a count summary ("3 columns • 1 sub-relation").
 */

import {
  Box,
  Button,
  Field,
  Flex,
  IconButton,
  MultiSelect,
  MultiSelectOption,
  SingleSelect,
  SingleSelectOption,
  Typography,
} from '@strapi/design-system';
import { Plus, Trash } from '@strapi/icons';
import { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';

import { getTranslation } from '../../utils/getTranslation.js';

const MAX_RELATION_DEPTH = 2;

/**
 * @param {Object} props
 * @param {{ uid: string, attributes: Array }} props.ownerContentType
 * @param {Map<string, { uid: string, attributes: Array }>} props.contentTypesByUid
 * @param {Record<string, unknown>} props.value
 * @param {(next: Record<string, unknown>) => void} props.onChange
 * @param {number} [props.depth]
 */
const RelationBuilder = ({ ownerContentType, contentTypesByUid, value, onChange, depth = 1 }) => {
  const { formatMessage } = useIntl();
  const [pickerKey, setPickerKey] = useState('');

  const entries = useMemo(() => Object.entries(value ?? {}), [value]);
  const usedKeys = useMemo(() => new Set(entries.map(([k]) => k)), [entries]);
  const candidateRelations = useMemo(
    () =>
      (ownerContentType?.attributes ?? []).filter(
        (attribute) => attribute.type === 'relation' && !usedKeys.has(attribute.name)
      ),
    [ownerContentType, usedKeys]
  );

  const updateChild = (key, nextNode) => {
    const next = { ...(value ?? {}) };
    if (nextNode === null || nextNode === undefined) delete next[key];
    else next[key] = nextNode;
    onChange(next);
  };

  const addRelation = () => {
    if (!pickerKey) return;
    updateChild(pickerKey, { columns: [] });
    setPickerKey('');
  };

  const isTopLevel = depth === 1;

  return (
    <Box>
      {isTopLevel && (
        <Box marginBottom={3}>
          <Typography variant="delta" as="h3">
            {formatMessage({ id: getTranslation('settings.form.relations.label') })}
          </Typography>
          <Box marginTop={1}>
            <Typography textColor="neutral600" variant="pi">
              {formatMessage({ id: getTranslation('settings.form.relations.help') })}
            </Typography>
          </Box>
        </Box>
      )}

      {candidateRelations.length > 0 && (
        <Flex gap={2} marginBottom={3} alignItems="flex-end">
          <Box flex="1">
            <Field.Root id={`excel-export-add-relation-${depth}`} name="add-relation">
              <SingleSelect
                placeholder={formatMessage({
                  id: getTranslation('settings.form.relations.add'),
                })}
                value={pickerKey}
                onChange={(next) => setPickerKey(next ?? '')}
              >
                {candidateRelations.map((attribute) => (
                  <SingleSelectOption key={attribute.name} value={attribute.name}>
                    {attribute.name} → {attribute.target ?? '?'}
                  </SingleSelectOption>
                ))}
              </SingleSelect>
            </Field.Root>
          </Box>
          <Button
            variant="secondary"
            startIcon={<Plus />}
            disabled={!pickerKey}
            onClick={addRelation}
          >
            {formatMessage({ id: getTranslation('settings.form.relations.add') })}
          </Button>
        </Flex>
      )}

      {entries.length === 0 ? (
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
            {formatMessage({ id: getTranslation('settings.form.relations.empty') })}
          </Typography>
        </Box>
      ) : (
        <Flex direction="row" wrap="wrap" gap={3}>
          {entries.map(([key, node]) => (
            <RelationNode
              key={key}
              relationKey={key}
              ownerContentType={ownerContentType}
              contentTypesByUid={contentTypesByUid}
              value={node}
              onChange={(nextNode) => updateChild(key, nextNode)}
              onRemove={() => updateChild(key, null)}
              depth={depth}
            />
          ))}
        </Flex>
      )}
    </Box>
  );
};

const RelationNode = ({
  relationKey,
  ownerContentType,
  contentTypesByUid,
  value,
  onChange,
  onRemove,
  depth,
}) => {
  const { formatMessage } = useIntl();
  const ownerAttribute = ownerContentType?.attributes?.find(
    (attribute) => attribute.name === relationKey
  );
  const targetUid = ownerAttribute?.target ?? null;
  const targetContentType = targetUid ? contentTypesByUid.get(targetUid) : null;
  const targetScalars = (targetContentType?.attributes ?? []).filter(
    (attribute) => attribute.isScalar
  );

  const columnCount = Array.isArray(value?.columns) ? value.columns.length : 0;
  const subRelationCount = value?.relation ? Object.keys(value.relation).length : 0;

  const handleColumns = (next) => {
    const cleaned = { ...(value ?? {}) };
    if (next.length === 0) delete cleaned.columns;
    else cleaned.columns = next;
    onChange(cleaned);
  };

  const handleNestedChange = (nextRelations) => {
    const cleaned = { ...(value ?? {}) };
    if (Object.keys(nextRelations).length === 0) delete cleaned.relation;
    else cleaned.relation = nextRelations;
    onChange(cleaned);
  };

  const canDrill = depth < MAX_RELATION_DEPTH && targetContentType;
  const accentColor = depth === 1 ? '#7b79ff' : '#ffa376';

  return (
    <Box
      background="neutral0"
      padding={4}
      hasRadius
      style={{
        minHeight: 289,
        border: '1px solid #dcdce4',
        borderLeft: `4px solid ${accentColor}`,
      }}
    >
      <Flex justifyContent="space-between" alignItems="flex-start" marginBottom={3}>
        <Flex direction="column" gap={1}>
          <Flex gap={2} alignItems="center">
            <Typography fontWeight="bold" variant="omega">
              {relationKey}
            </Typography>
            <Typography textColor="neutral500" variant="pi">
              →
            </Typography>
            <Typography textColor="neutral600" variant="pi">
              {targetUid ?? '—'}
            </Typography>
          </Flex>
          <Typography textColor="neutral600" variant="pi">
            {summary(columnCount, subRelationCount, formatMessage)}
          </Typography>
        </Flex>
        <IconButton
          label={formatMessage({ id: getTranslation('settings.list.row.action.delete') })}
          variant="ghost"
          onClick={onRemove}
        >
          <Trash />
        </IconButton>
      </Flex>

      <Field.Root id={`excel-export-${relationKey}-columns`} name={`${relationKey}.columns`}>
        <Field.Label>
          {formatMessage({ id: getTranslation('settings.form.relations.columns') })}
        </Field.Label>
        <MultiSelect
          value={value?.columns ?? []}
          onChange={handleColumns}
          withTags
          placeholder={
            targetScalars.length === 0
              ? formatMessage({ id: getTranslation('settings.form.relations.noColumns') })
              : undefined
          }
          disabled={targetScalars.length === 0}
        >
          {targetScalars.map((attribute) => (
            <MultiSelectOption key={attribute.name} value={attribute.name}>
              {attribute.name}
            </MultiSelectOption>
          ))}
        </MultiSelect>
      </Field.Root>

      {canDrill && (
        <Box marginTop={4} paddingLeft={4} style={{ borderLeft: '2px solid #f0f0f4' }}>
          <Box marginBottom={2}>
            <Typography variant="sigma" textColor="neutral600">
              {formatMessage({ id: getTranslation('settings.form.relations.subRelations') })}
            </Typography>
          </Box>
          <RelationBuilder
            ownerContentType={targetContentType}
            contentTypesByUid={contentTypesByUid}
            value={value?.relation ?? {}}
            onChange={handleNestedChange}
            depth={depth + 1}
          />
        </Box>
      )}
    </Box>
  );
};

/**
 * @param {number} columnCount
 * @param {number} subRelationCount
 * @param {(d: Object, v?: Object) => string} formatMessage
 * @returns {string}
 */
const summary = (columnCount, subRelationCount, formatMessage) => {
  const parts = [];
  parts.push(
    formatMessage(
      { id: getTranslation('settings.form.relations.columnCount') },
      { count: columnCount }
    )
  );
  if (subRelationCount > 0) {
    parts.push(
      formatMessage(
        { id: getTranslation('settings.form.relations.subRelationCount') },
        { count: subRelationCount }
      )
    );
  }
  return parts.join(' • ');
};

export { RelationBuilder };
