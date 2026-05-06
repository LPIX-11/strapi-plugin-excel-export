/**
 * @file Native-fetch binary download with Strapi admin auth.
 *
 * Strapi 5's `useFetchClient` is a `fetch` wrapper that always JSON-parses
 * the response — it silently ignores `responseType: 'arraybuffer'`. For
 * binary endpoints (xlsx workbooks) we read the admin JWT directly from
 * the same place `getFetchClient` reads it (`localStorage.jwtToken`,
 * cookie fallback) and call `fetch()` with `arrayBuffer()`.
 */

const TOKEN_STORAGE_KEY = 'jwtToken';

/**
 * @returns {string | null}
 */
const readAdminToken = () => {
  try {
    const fromLocalStorage = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (fromLocalStorage) return JSON.parse(fromLocalStorage);
  } catch {
    /* fall through to cookie */
  }
  return readCookie(TOKEN_STORAGE_KEY);
};

/**
 * @param {string} name
 * @returns {string | null}
 */
const readCookie = (name) => {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
};

/**
 * Performs an authenticated GET that returns an `ArrayBuffer`. Throws on
 * non-2xx responses with a structured error suitable for logging.
 *
 * @param {string} url
 * @returns {Promise<ArrayBuffer>}
 */
export const fetchAdminArrayBuffer = async (url) => {
  const token = readAdminToken();
  const headers = { Accept: '*/*' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    const error = new Error(`HTTP ${response.status} ${response.statusText}`);
    error.status = response.status;
    error.responseText = text;
    throw error;
  }

  return response.arrayBuffer();
};
