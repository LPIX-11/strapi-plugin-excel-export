/**
 * @file Run-export page (Plugins → Excel Export).
 *
 * Replaces the v1 HomePage:
 *   - Uses RTK Query for dropdown + preview (cached, auth-aware).
 *   - Uses native `fetch` via `fetchAdminArrayBuffer` for the binary
 *     download. Strapi's `useFetchClient` is a fetch wrapper that always
 *     JSON-parses the body and ignores `responseType` — unusable for
 *     binary endpoints.
 *   - Uses `@strapi/design-system` Table for the preview (drops
 *     react-data-table-component).
 *   - Bilingual labels via react-intl.
 */

import {
  Alert,
  Box,
  Button,
  Field,
  Flex,
  Loader,
  SingleSelect,
  SingleSelectOption,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Typography,
} from '@strapi/design-system';
import { Page, useNotification } from '@strapi/strapi/admin';
import { useState } from 'react';
import { useIntl } from 'react-intl';

import { PLUGIN_ID } from '../pluginId.js';
import { useGetExportConfigsQuery, useLazyGetExportPreviewQuery } from '../services/api.js';
import { fetchAdminArrayBuffer } from '../utils/downloadBlob.js';
import { buildExportFileName, prettifyKey, renderCellValue } from '../utils/formatters.js';
import { getTranslation } from '../utils/getTranslation.js';
import { saveBlob } from '../utils/saveBlob.js';

const PREVIEW_PAGE_SIZE = 10;
const PREVIEW_PAGE_FIRST = 1;
const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const ExportPage = () => {
  const { formatMessage } = useIntl();
  const { toggleNotification } = useNotification();

  const [selectedUid, setSelectedUid] = useState('');
  const [page, setPage] = useState(PREVIEW_PAGE_FIRST);

  const configsQuery = useGetExportConfigsQuery();
  const [fetchPreview, previewQuery] = useLazyGetExportPreviewQuery();

  const handleSelect = async (uid) => {
    setSelectedUid(uid ?? '');
    setPage(PREVIEW_PAGE_FIRST);
    if (uid) {
      await fetchPreview({ uid, limit: PREVIEW_PAGE_SIZE, offset: 0 });
    }
  };

  const handlePage = async (nextPage) => {
    if (!selectedUid) return;
    setPage(nextPage);
    await fetchPreview({
      uid: selectedUid,
      limit: PREVIEW_PAGE_SIZE,
      offset: (nextPage - PREVIEW_PAGE_FIRST) * PREVIEW_PAGE_SIZE,
    });
  };

  const handleClear = () => {
    setSelectedUid('');
    setPage(PREVIEW_PAGE_FIRST);
  };

  const handleDownload = async () => {
    if (!selectedUid) return;
    try {
      const url = `/${PLUGIN_ID}/export/download?uid=${encodeURIComponent(selectedUid)}`;
      const buffer = await fetchAdminArrayBuffer(url);
      const fileName = buildExportFileName(selectedUid);
      saveBlob(buffer, fileName, XLSX_MIME_TYPE);
      toggleNotification({
        type: 'success',
        message: formatMessage({ id: getTranslation('export.download.success') }, { fileName }),
      });
    } catch (error) {
      console.error('[excel-export] download failed', {
        status: error?.status,
        responseText: error?.responseText,
        message: error?.message,
        error,
      });
      toggleNotification({
        type: 'danger',
        message: formatMessage({ id: getTranslation('export.download.error') }),
      });
    }
  };

  if (configsQuery.isLoading) return <Page.Loading />;
  if (configsQuery.isError) return <Page.Error />;

  const configs = configsQuery.data ?? [];
  const previewData = previewQuery.data ?? { data: [], count: 0, columns: [] };
  const totalPages = Math.max(PREVIEW_PAGE_FIRST, Math.ceil(previewData.count / PREVIEW_PAGE_SIZE));

  return (
    <Page.Main>
      <Box padding={8}>
        <Box marginBottom={6}>
          <Typography variant="alpha" as="h1">
            {formatMessage({ id: getTranslation('export.title') })}
          </Typography>
          <Typography textColor="neutral600" variant="omega">
            {formatMessage({ id: getTranslation('export.subtitle') })}
          </Typography>
        </Box>

        <Box background="neutral0" padding={6} hasRadius shadow="tableShadow" marginBottom={6}>
          <Flex direction="column" gap={4} alignItems="flex-start">
            <Box width="100%" maxWidth="32rem">
              <Field.Root id="excel-export-select" name="excel-export-select">
                <Field.Label>
                  {formatMessage({ id: getTranslation('export.dropdown.label') })}
                </Field.Label>
                <SingleSelect
                  placeholder={formatMessage({ id: getTranslation('export.dropdown.placeholder') })}
                  value={selectedUid}
                  onChange={handleSelect}
                  onClear={handleClear}
                >
                  {configs.map((config) => (
                    <SingleSelectOption key={config.value} value={config.value}>
                      {config.label}
                    </SingleSelectOption>
                  ))}
                </SingleSelect>
              </Field.Root>
              {configs.length === 0 && (
                <Box marginTop={2}>
                  <Typography textColor="neutral600" variant="pi">
                    {formatMessage({ id: getTranslation('export.dropdown.empty') })}
                  </Typography>
                </Box>
              )}
            </Box>

            <Flex gap={3} marginTop={2}>
              <Button variant="default" disabled={!selectedUid} onClick={handleDownload}>
                {formatMessage({ id: getTranslation('export.action.download') })}
              </Button>
              <Button variant="secondary" disabled={!selectedUid} onClick={handleClear}>
                {formatMessage({ id: getTranslation('export.action.clear') })}
              </Button>
            </Flex>
          </Flex>
        </Box>

        {selectedUid && (
          <Box background="neutral0" padding={6} hasRadius shadow="tableShadow">
            <PreviewSection
              loading={previewQuery.isLoading || previewQuery.isFetching}
              error={previewQuery.isError}
              previewData={previewData}
              page={page}
              totalPages={totalPages}
              onPageChange={handlePage}
            />
          </Box>
        )}
      </Box>
    </Page.Main>
  );
};

const PreviewSection = ({ loading, error, previewData, page, totalPages, onPageChange }) => {
  const { formatMessage } = useIntl();

  if (loading) {
    return (
      <Flex padding={6} justifyContent="center">
        <Loader />
      </Flex>
    );
  }

  if (error) {
    return <Alert variant="danger" title={formatMessage({ id: getTranslation('common.error') })} />;
  }

  const rows = previewData.data ?? [];

  if (rows.length === 0) {
    return <Typography>{formatMessage({ id: getTranslation('export.preview.empty') })}</Typography>;
  }

  return (
    <>
      <Box marginBottom={4}>
        <Typography variant="beta" as="h2">
          {formatMessage({ id: getTranslation('export.preview.title') })}
        </Typography>
        <Typography textColor="neutral600" variant="pi">
          {formatMessage(
            { id: getTranslation('export.preview.subtitle') },
            { count: rows.length, total: previewData.count }
          )}
        </Typography>
      </Box>
      <PreviewTable columns={previewData.columns} rows={rows} />
      <Flex justifyContent="flex-end" gap={2} marginTop={4}>
        <Button variant="tertiary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          ‹
        </Button>
        <Box paddingLeft={2} paddingRight={2}>
          <Typography>
            {page} / {totalPages}
          </Typography>
        </Box>
        <Button
          variant="tertiary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          ›
        </Button>
      </Flex>
    </>
  );
};

const PreviewTable = ({ columns, rows }) => (
  <Table colCount={columns.length} rowCount={rows.length}>
    <Thead>
      <Tr>
        {columns.map((key) => (
          <Th key={key}>
            <Typography variant="sigma">{prettifyKey(key)}</Typography>
          </Th>
        ))}
      </Tr>
    </Thead>
    <Tbody>
      {rows.map((row, rowIndex) => (
        <Tr key={rowIndex}>
          {columns.map((key) => (
            <Td key={key}>
              <Typography>{renderCellValue(row[key])}</Typography>
            </Td>
          ))}
        </Tr>
      ))}
    </Tbody>
  </Table>
);

export { ExportPage };
