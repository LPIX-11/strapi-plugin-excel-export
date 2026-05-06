/**
 * @file Multi-select for the scalar attributes of a content-type.
 *
 * Driven by the metadata payload from `/meta/content-types`; only attributes
 * flagged `isScalar` are exposed.
 */
import { Field, MultiSelect, MultiSelectOption } from '@strapi/design-system';
import { useIntl } from 'react-intl';

import { getTranslation } from '../../utils/getTranslation.js';

/**
 * @param {Object} props
 * @param {Array<{ name: string, type: string, isScalar: boolean }>} props.attributes
 * @param {string[]} props.value
 * @param {(next: string[]) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
const ColumnPicker = ({ attributes, value, onChange, disabled }) => {
  const { formatMessage } = useIntl();
  const scalars = (attributes ?? []).filter((attribute) => attribute.isScalar);

  return (
    <Field.Root id="excel-export-columns" name="columns" required>
      <Field.Label>
        {formatMessage({ id: getTranslation('settings.form.columns.label') })}
      </Field.Label>
      <Field.Hint>{formatMessage({ id: getTranslation('settings.form.columns.help') })}</Field.Hint>
      <MultiSelect disabled={disabled} value={value ?? []} onChange={onChange} withTags>
        {scalars.map((attribute) => (
          <MultiSelectOption key={attribute.name} value={attribute.name}>
            {attribute.name}
          </MultiSelectOption>
        ))}
      </MultiSelect>
    </Field.Root>
  );
};

export { ColumnPicker };
