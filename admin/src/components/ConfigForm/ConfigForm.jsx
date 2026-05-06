/**
 * @file Combined Excel-export configuration form.
 *
 * Owns the `formState` object and emits `onSubmit(formState)` with the same
 * shape the server validator expects. Composition: a few primitives + the
 * three richer pickers (`ColumnPicker`, `RelationBuilder`, `RolesSelector`).
 */
import {
  Accordion,
  Box,
  Button,
  Field,
  Flex,
  SingleSelect,
  SingleSelectOption,
  TextInput,
  Toggle,
  Typography,
} from '@strapi/design-system';
import { useMemo } from 'react';
import { useIntl } from 'react-intl';

import { getTranslation } from '../../utils/getTranslation.js';

import { ColumnPicker } from './ColumnPicker.jsx';
import { LabelEditor } from './LabelEditor.jsx';
import { RelationBuilder } from './RelationBuilder.jsx';
import { RolesSelector } from './RolesSelector.jsx';

/**
 * @param {Object} props
 * @param {Object} props.formState
 * @param {(next: Object) => void} props.onChange
 * @param {() => void} props.onSubmit
 * @param {() => void} props.onCancel
 * @param {boolean} props.submitting
 * @param {boolean} props.isCreate
 * @param {Array} props.contentTypes
 * @param {Array} props.roles
 */
const ConfigForm = ({
  formState,
  onChange,
  onSubmit,
  onCancel,
  submitting,
  isCreate,
  contentTypes,
  roles,
}) => {
  const { formatMessage } = useIntl();

  const contentTypeList = Array.isArray(contentTypes) ? contentTypes : [];
  const roleList = Array.isArray(roles) ? roles : [];

  const contentTypesByUid = useMemo(() => {
    const map = new Map();
    for (const ct of contentTypeList) map.set(ct.uid, ct);
    return map;
  }, [contentTypeList]);

  const selectedContentType = contentTypesByUid.get(formState.uid);

  const handle = (key) => (next) => onChange({ ...formState, [key]: next });

  return (
    <Box>
      <Flex direction="column" gap={5} alignItems="stretch">
        <Field.Root id="excel-export-uid" name="uid" required>
          <Field.Label>
            {formatMessage({ id: getTranslation('settings.form.uid.label') })}
          </Field.Label>
          <Field.Hint>{formatMessage({ id: getTranslation('settings.form.uid.help') })}</Field.Hint>
          <SingleSelect
            disabled={!isCreate}
            placeholder={formatMessage({ id: getTranslation('settings.form.uid.placeholder') })}
            value={formState.uid}
            onChange={(next) =>
              onChange({ ...formState, uid: next ?? '', columns: [], relations: {} })
            }
          >
            {contentTypeList
              .filter((ct) => ct.kind === 'collectionType')
              .map((ct) => (
                <SingleSelectOption key={ct.uid} value={ct.uid}>
                  {ct.label} ({ct.uid})
                </SingleSelectOption>
              ))}
          </SingleSelect>
        </Field.Root>

        <Field.Root id="excel-export-label" name="label">
          <Field.Label>
            {formatMessage({ id: getTranslation('settings.form.label.label') })}
          </Field.Label>
          <TextInput
            placeholder={formatMessage({ id: getTranslation('settings.form.label.placeholder') })}
            value={formState.label ?? ''}
            onChange={(event) => handle('label')(event.target.value)}
          />
        </Field.Root>

        <Field.Root id="excel-export-enabled" name="enabled">
          <Field.Label>
            {formatMessage({ id: getTranslation('settings.form.enabled.label') })}
          </Field.Label>
          <Toggle
            checked={formState.enabled !== false}
            onChange={(event) => handle('enabled')(event.target.checked)}
            onLabel="On"
            offLabel="Off"
          />
        </Field.Root>

        <ColumnPicker
          attributes={selectedContentType?.attributes ?? []}
          value={formState.columns ?? []}
          onChange={handle('columns')}
          disabled={!selectedContentType}
        />

        <RelationBuilder
          ownerContentType={selectedContentType}
          contentTypesByUid={contentTypesByUid}
          value={formState.relations ?? {}}
          onChange={handle('relations')}
        />

        <LabelEditor
          formState={formState}
          value={formState.columnLabels ?? {}}
          onChange={handle('columnLabels')}
        />

        <RolesSelector
          roles={roleList}
          value={formState.allowedRoles ?? []}
          onChange={handle('allowedRoles')}
        />

        <Flex gap={4}>
          <Field.Root id="excel-export-locale" name="locale" style={{ flex: 1 }}>
            <Field.Label>
              {formatMessage({ id: getTranslation('settings.form.locale.label') })}
            </Field.Label>
            <Field.Hint>
              {formatMessage({ id: getTranslation('settings.form.locale.help') })}
            </Field.Hint>
            <TextInput
              placeholder={formatMessage({
                id: getTranslation('settings.form.locale.placeholder'),
              })}
              value={formState.locale ?? ''}
              onChange={(event) => handle('locale')(event.target.value)}
            />
          </Field.Root>

          <Field.Root
            id="excel-export-fileNameTemplate"
            name="fileNameTemplate"
            style={{ flex: 1 }}
          >
            <Field.Label>
              {formatMessage({ id: getTranslation('settings.form.fileNameTemplate.label') })}
            </Field.Label>
            <TextInput
              placeholder={formatMessage({
                id: getTranslation('settings.form.fileNameTemplate.placeholder'),
              })}
              value={formState.fileNameTemplate ?? ''}
              onChange={(event) => handle('fileNameTemplate')(event.target.value)}
            />
          </Field.Root>
        </Flex>

        <Accordion.Root>
          <Accordion.Item value="advanced">
            <Accordion.Header>
              <Accordion.Trigger>
                {formatMessage({ id: getTranslation('settings.form.advanced.title') })}
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>
              <Box padding={4}>
                <Typography variant="pi" textColor="neutral600">
                  {formatMessage({ id: getTranslation('settings.form.advanced.summary') })}
                </Typography>
                <Box
                  as="pre"
                  marginTop={2}
                  padding={3}
                  background="neutral100"
                  hasRadius
                  style={{ overflowX: 'auto', fontSize: '0.85rem' }}
                >
                  {JSON.stringify(formState, null, 2)}
                </Box>
              </Box>
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>

        <Flex gap={3} justifyContent="flex-end">
          <Button variant="tertiary" onClick={onCancel} disabled={submitting}>
            {formatMessage({ id: getTranslation('settings.edit.action.cancel') })}
          </Button>
          <Button onClick={onSubmit} loading={submitting} disabled={submitting}>
            {formatMessage({ id: getTranslation('settings.edit.action.save') })}
          </Button>
        </Flex>
      </Flex>
    </Box>
  );
};

export { ConfigForm };
