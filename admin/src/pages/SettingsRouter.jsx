/**
 * @file Routing inside Settings → Excel Export.
 *
 *   /settings/excel-export        → list
 *   /settings/excel-export/create → empty edit form
 *   /settings/excel-export/:uid   → edit form preloaded with the config
 */
import { Page } from '@strapi/strapi/admin';
import { Route, Routes } from 'react-router-dom';

import { SettingsEditPage } from './SettingsEditPage.jsx';
import { SettingsListPage } from './SettingsListPage.jsx';

const SettingsRouter = () => (
  <Routes>
    <Route index element={<SettingsListPage />} />
    <Route path="create" element={<SettingsEditPage />} />
    <Route path=":uid" element={<SettingsEditPage />} />
    <Route path="*" element={<Page.Error />} />
  </Routes>
);

export { SettingsRouter };
