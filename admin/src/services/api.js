/**
 * @file RTK Query slice for the plugin's admin endpoints.
 *
 * Plugged into Strapi's shared `adminApi` so requests inherit the admin auth
 * header and the same base URL handling that powers Content Manager. The
 * binary `download` endpoint is intentionally NOT exposed here — RTK Query's
 * cache plays badly with `arraybuffer`; consumers use `useFetchClient` for it.
 */
import { adminApi } from '@strapi/strapi/admin';

import { PLUGIN_ID } from '../pluginId.js';

const BASE = `/${PLUGIN_ID}`;

const TAG = Object.freeze({
  CONFIG: 'ExcelExportConfig',
  CT: 'ExcelExportContentType',
  ROLE: 'ExcelExportRole',
});

/**
 * Coerces an arbitrary RTK response shape into an array. Defends against the
 * controllers occasionally returning `{ data: {} }` on a partial failure path
 * — the `?? []` fallback alone is not enough because a present-but-non-array
 * value short-circuits past it.
 *
 * @param {unknown} response
 * @returns {unknown[]}
 */
const coerceToArray = (response) => {
  const data = response && typeof response === 'object' ? response.data : undefined;
  return Array.isArray(data) ? data : [];
};

/**
 * @param {unknown} response
 * @returns {unknown}
 */
const coerceToObject = (response) => {
  const data = response && typeof response === 'object' ? response.data : null;
  return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
};

/* eslint-disable max-lines-per-function -- RTK Query endpoint definitions are
   data, not control flow; splitting them across files makes the contract
   harder to scan. */
const api = adminApi
  .enhanceEndpoints({ addTagTypes: [TAG.CONFIG, TAG.CT, TAG.ROLE] })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ── Configurations CRUD ────────────────────────────────────
      getConfigs: builder.query({
        query: () => `${BASE}/configs`,
        transformResponse: coerceToArray,
        providesTags: (result) =>
          result
            ? [
                ...result.map((config) => ({ type: TAG.CONFIG, id: config.uid })),
                { type: TAG.CONFIG, id: 'LIST' },
              ]
            : [{ type: TAG.CONFIG, id: 'LIST' }],
      }),

      getConfig: builder.query({
        query: (uid) => `${BASE}/configs/${encodeURIComponent(uid)}`,
        transformResponse: coerceToObject,
        providesTags: (_result, _err, uid) => [{ type: TAG.CONFIG, id: uid }],
      }),

      createConfig: builder.mutation({
        query: (body) => ({
          url: `${BASE}/configs`,
          method: 'POST',
          data: body,
        }),
        invalidatesTags: [{ type: TAG.CONFIG, id: 'LIST' }],
      }),

      updateConfig: builder.mutation({
        query: ({ uid, body }) => ({
          url: `${BASE}/configs/${encodeURIComponent(uid)}`,
          method: 'PUT',
          data: body,
        }),
        invalidatesTags: (_result, _err, { uid }) => [
          { type: TAG.CONFIG, id: uid },
          { type: TAG.CONFIG, id: 'LIST' },
        ],
      }),

      deleteConfig: builder.mutation({
        query: (uid) => ({
          url: `${BASE}/configs/${encodeURIComponent(uid)}`,
          method: 'DELETE',
        }),
        invalidatesTags: [{ type: TAG.CONFIG, id: 'LIST' }],
      }),

      // ── Metadata for Settings form pickers ────────────────────
      getContentTypes: builder.query({
        query: () => `${BASE}/meta/content-types`,
        transformResponse: coerceToArray,
        providesTags: [{ type: TAG.CT, id: 'LIST' }],
      }),

      getRoles: builder.query({
        query: () => `${BASE}/meta/roles`,
        transformResponse: coerceToArray,
        providesTags: [{ type: TAG.ROLE, id: 'LIST' }],
      }),

      // ── Runtime export endpoints ──────────────────────────────
      getExportConfigs: builder.query({
        query: () => `${BASE}/export/configs`,
        transformResponse: coerceToArray,
        providesTags: [{ type: TAG.CONFIG, id: 'DROPDOWN' }],
      }),

      getExportPreview: builder.query({
        // Strapi's adminApi baseQuery doesn't honour an axios-style `params`
        // object — query string must be encoded into the URL itself.
        query: ({ uid, limit, offset }) => {
          const search = new URLSearchParams({
            uid: String(uid),
            limit: String(limit),
            offset: String(offset),
          }).toString();
          return `${BASE}/export/preview?${search}`;
        },
        transformResponse: (response) => ({
          data: Array.isArray(response?.data) ? response.data : [],
          count: typeof response?.count === 'number' ? response.count : 0,
          columns: Array.isArray(response?.columns) ? response.columns : [],
        }),
      }),
    }),
  });

/* eslint-enable max-lines-per-function */

export const {
  useGetConfigsQuery,
  useGetConfigQuery,
  useCreateConfigMutation,
  useUpdateConfigMutation,
  useDeleteConfigMutation,
  useGetContentTypesQuery,
  useGetRolesQuery,
  useGetExportConfigsQuery,
  useGetExportPreviewQuery,
  useLazyGetExportPreviewQuery,
} = api;

export default api;
