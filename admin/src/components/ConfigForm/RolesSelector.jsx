/**
 * @file Multi-select for admin role codes. Empty selection means "any
 * caller with the export.run permission may run this export".
 */
import { Field, MultiSelect, MultiSelectOption } from '@strapi/design-system';
import { useIntl } from 'react-intl';

import { getTranslation } from '../../utils/getTranslation.js';

/**
 * @param {Object} props
 * @param {Array<{ id: number, code: string, name: string }>} props.roles
 * @param {string[]} props.value
 * @param {(next: string[]) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
const RolesSelector = ({ roles, value, onChange, disabled }) => {
  const { formatMessage } = useIntl();

  return (
    <Field.Root id="excel-export-allowed-roles" name="allowedRoles">
      <Field.Label>
        {formatMessage({ id: getTranslation('settings.form.allowedRoles.label') })}
      </Field.Label>
      <Field.Hint>
        {formatMessage({ id: getTranslation('settings.form.allowedRoles.help') })}
      </Field.Hint>
      <MultiSelect disabled={disabled} value={value ?? []} onChange={onChange} withTags>
        {(roles ?? []).map((role) => (
          <MultiSelectOption key={role.code} value={role.code}>
            {role.name} ({role.code})
          </MultiSelectOption>
        ))}
      </MultiSelect>
    </Field.Root>
  );
};

export { RolesSelector };
