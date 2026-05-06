/**
 * @file Settings → Excel Export list page.
 *
 * Lists every configuration with edit / delete actions. Uses RTK Query for
 * the data layer and the design-system Table for rendering.
 */

import {
  Box,
  Button,
  Dialog,
  Flex,
  IconButton,
  Status,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Typography,
} from '@strapi/design-system';
import { Pencil, Plus, Trash } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useNavigate } from 'react-router-dom';

import { useDeleteConfigMutation, useGetConfigsQuery } from '../services/api.js';
import { getTranslation } from '../utils/getTranslation.js';

const SettingsListPage = () => {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { toggleNotification } = useNotification();
  const { data: configs = [], isLoading, isError } = useGetConfigsQuery();
  const [deleteConfig, deleteState] = useDeleteConfigMutation();
  const [pendingDelete, setPendingDelete] = useState(null);

  if (isLoading) return <Page.Loading />;
  if (isError) return <Page.Error />;

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteConfig(pendingDelete.uid).unwrap();
      toggleNotification({
        type: 'success',
        message: formatMessage({ id: getTranslation('settings.delete.success') }),
      });
    } catch {
      toggleNotification({
        type: 'danger',
        message: formatMessage({ id: getTranslation('settings.delete.error') }),
      });
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <Page.Main>
      <Layouts.Header
        title={formatMessage({ id: getTranslation('settings.title') })}
        subtitle={formatMessage({ id: getTranslation('settings.description') })}
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => navigate('create')}>
            {formatMessage({ id: getTranslation('settings.list.action.create') })}
          </Button>
        }
      />
      <Layouts.Content>
        {configs.length === 0 ? (
          <EmptyState />
        ) : (
          <ConfigTable
            configs={configs}
            onEdit={(uid) => navigate(encodeURIComponent(uid))}
            onDelete={(config) => setPendingDelete(config)}
          />
        )}
      </Layouts.Content>

      <Dialog.Root open={Boolean(pendingDelete)} onOpenChange={() => setPendingDelete(null)}>
        <Dialog.Content>
          <Dialog.Header>
            {formatMessage({ id: getTranslation('settings.delete.confirm.title') })}
          </Dialog.Header>
          <Dialog.Body>
            <Typography>
              {formatMessage(
                { id: getTranslation('settings.delete.confirm.description') },
                { uid: pendingDelete?.uid }
              )}
            </Typography>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Cancel>
              <Button variant="tertiary" onClick={() => setPendingDelete(null)}>
                {formatMessage({ id: getTranslation('settings.delete.confirm.cancel') })}
              </Button>
            </Dialog.Cancel>
            <Dialog.Action>
              <Button
                variant="danger-light"
                loading={deleteState.isLoading}
                onClick={handleConfirmDelete}
              >
                {formatMessage({ id: getTranslation('settings.delete.confirm.confirm') })}
              </Button>
            </Dialog.Action>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </Page.Main>
  );
};

const EmptyState = () => {
  const { formatMessage } = useIntl();
  return (
    <Box paddingTop={6} paddingBottom={6} textAlign="center">
      <Typography variant="beta" as="h2">
        {formatMessage({ id: getTranslation('settings.list.empty.title') })}
      </Typography>
      <Box marginTop={2}>
        <Typography textColor="neutral600">
          {formatMessage({ id: getTranslation('settings.list.empty.description') })}
        </Typography>
      </Box>
    </Box>
  );
};

const ConfigTable = ({ configs, onEdit, onDelete }) => {
  const { formatMessage } = useIntl();
  return (
    <Table colCount={5} rowCount={configs.length}>
      <Thead>
        <Tr>
          <Th>
            <Typography variant="sigma">
              {formatMessage({ id: getTranslation('settings.list.column.label') })}
            </Typography>
          </Th>
          <Th>
            <Typography variant="sigma">
              {formatMessage({ id: getTranslation('settings.list.column.uid') })}
            </Typography>
          </Th>
          <Th>
            <Typography variant="sigma">
              {formatMessage({ id: getTranslation('settings.list.column.enabled') })}
            </Typography>
          </Th>
          <Th>
            <Typography variant="sigma">
              {formatMessage({ id: getTranslation('settings.list.column.allowedRoles') })}
            </Typography>
          </Th>
          <Th>
            <Typography variant="sigma">
              {formatMessage({ id: getTranslation('settings.list.column.actions') })}
            </Typography>
          </Th>
        </Tr>
      </Thead>
      <Tbody>
        {configs.map((config) => (
          <Tr key={config.uid}>
            <Td>
              <Typography>{config.label || config.uid}</Typography>
            </Td>
            <Td>
              <Typography textColor="neutral600">{config.uid}</Typography>
            </Td>
            <Td>
              <Status
                variant={config.enabled === false ? 'secondary' : 'success'}
                showBullet={false}
              >
                {config.enabled === false ? 'Off' : 'On'}
              </Status>
            </Td>
            <Td>
              <Typography>
                {Array.isArray(config.allowedRoles) && config.allowedRoles.length > 0
                  ? formatMessage(
                      { id: getTranslation('settings.list.allowedRoles.count') },
                      { count: config.allowedRoles.length }
                    )
                  : formatMessage({ id: getTranslation('settings.list.allowedRoles.everyone') })}
              </Typography>
            </Td>
            <Td>
              <Flex gap={2}>
                <IconButton
                  label={formatMessage({ id: getTranslation('settings.list.row.action.edit') })}
                  onClick={() => onEdit(config.uid)}
                >
                  <Pencil />
                </IconButton>
                <IconButton
                  label={formatMessage({ id: getTranslation('settings.list.row.action.delete') })}
                  variant="danger-light"
                  onClick={() => onDelete(config)}
                >
                  <Trash />
                </IconButton>
              </Flex>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
};

export { SettingsListPage };
