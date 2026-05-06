/**
 * @file Top-level admin route container for the Plugins → Excel Export page.
 * Settings pages are mounted separately by Strapi via `app.addSettingsLink`.
 */
import { Page } from '@strapi/strapi/admin';
import { Route, Routes } from 'react-router-dom';

import { ExportPage } from './ExportPage.jsx';

const App = () => (
  <Routes>
    <Route index element={<ExportPage />} />
    <Route path="*" element={<Page.Error />} />
  </Routes>
);

export { App };
