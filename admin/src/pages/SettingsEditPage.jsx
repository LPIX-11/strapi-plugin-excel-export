/**
 * @file Settings → Excel Export edit page (handles both create and update).
 *
 * Mounted at:
 *   - /settings/excel-export/create   → empty form
 *   - /settings/excel-export/:uid     → loads the existing config first
 *
 * Uses `useFetchClient` for the meta + config reads instead of RTK Query —
 * the meta endpoints don't need RTK's caching, and useFetchClient gives us
 * deterministic firing on mount with native query-string handling.
 */

import { Box } from '@strapi/design-system';
import { Layouts, Page, useFetchClient, useNotification } from '@strapi/strapi/admin';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { useNavigate, useParams } from 'react-router-dom';

import { ConfigForm } from '../components/ConfigForm/ConfigForm.jsx';
import { PLUGIN_ID } from '../pluginId.js';
import { useCreateConfigMutation, useUpdateConfigMutation } from '../services/api.js';
import { getTranslation } from '../utils/getTranslation.js';

const BASE = `/${PLUGIN_ID}`;

/**
 * @returns {Object}
 */
const emptyFormState = () => ({
  uid: '',
  label: '',
  columns: [],
  columnLabels: {},
  relations: {},
  filters: {},
  orderBy: undefined,
  locale: '',
  fileNameTemplate: '',
  enabled: true,
  allowedRoles: [],
});

const SettingsEditPage = () => {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { toggleNotification } = useNotification();
  const { get } = useFetchClient();
  const params = useParams();
  const isCreate = !params.uid || params.uid === 'create';
  const editingUid = isCreate ? null : decodeURIComponent(params.uid);

  const [formState, setFormState] = useState(emptyFormState);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const [contentTypes, setContentTypes] = useState([]);
  const [roles, setRoles] = useState([]);

  const [createConfig] = useCreateConfigMutation();
  const [updateConfig] = useUpdateConfigMutation();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setErrored(false);
      try {
        const [ctRes, rolesRes, configRes] = await Promise.all([
          get(`${BASE}/meta/content-types`),
          get(`${BASE}/meta/roles`),
          editingUid
            ? get(`${BASE}/configs/${encodeURIComponent(editingUid)}`)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;

        const ctData = ctRes?.data?.data ?? [];
        const rolesData = rolesRes?.data?.data ?? [];
        setContentTypes(Array.isArray(ctData) ? ctData : []);
        setRoles(Array.isArray(rolesData) ? rolesData : []);

        if (configRes?.data?.data) {
          setFormState({ ...emptyFormState(), ...configRes.data.data });
        }
      } catch (error) {
        if (cancelled) return;
        console.error('[excel-export] settings edit load failed', error);
        setErrored(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [editingUid, get]);

  if (loading) return <Page.Loading />;
  if (errored) return <Page.Error />;

  const handleCancel = () => navigate('..');

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (isCreate) {
        await createConfig(formState).unwrap();
        toggleNotification({
          type: 'success',
          message: formatMessage({ id: getTranslation('settings.edit.success.create') }),
        });
      } else {
        await updateConfig({ uid: editingUid, body: formState }).unwrap();
        toggleNotification({
          type: 'success',
          message: formatMessage({ id: getTranslation('settings.edit.success.update') }),
        });
      }
      navigate('..');
    } catch (error) {
      toggleNotification({
        type: 'danger',
        message:
          error?.data?.error?.message ??
          formatMessage({
            id: getTranslation(
              isCreate ? 'settings.edit.error.create' : 'settings.edit.error.update'
            ),
          }),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page.Main>
      <Layouts.Header
        title={
          isCreate
            ? formatMessage({ id: getTranslation('settings.edit.title.create') })
            : formatMessage(
                { id: getTranslation('settings.edit.title.update') },
                { uid: editingUid }
              )
        }
        navigationAction={null}
      />
      <Layouts.Content>
        <Box background="neutral0" padding={6} hasRadius shadow="tableShadow">
          <ConfigForm
            formState={formState}
            onChange={setFormState}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            submitting={submitting}
            isCreate={isCreate}
            contentTypes={contentTypes}
            roles={roles}
          />
        </Box>
      </Layouts.Content>
    </Page.Main>
  );
};

export { SettingsEditPage };
