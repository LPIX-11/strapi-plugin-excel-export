/**
 * @file Admin entrypoint. Registers:
 *   1. The "Plugins → Excel Export" menu link (export runtime UI).
 *   2. The "Settings → Excel Export" section + child link (config CRUD UI).
 *   3. Bilingual translation dictionaries (EN + FR).
 *
 * Each registration is gated by the matching RBAC action so users with
 * insufficient permissions never see the entry point.
 */
import { Initializer } from './components/Initializer.jsx';
import { PluginIcon } from './components/PluginIcon.jsx';
import { PERMISSIONS } from './permissions.js';
import { PLUGIN_ID } from './pluginId.js';
import { prefixPluginTranslations } from './utils/prefixPluginTranslations.js';

const SETTINGS_SECTION_ID = 'excel-export';

export default {
  register(app) {
    app.addMenuLink({
      to: `plugins/${PLUGIN_ID}`,
      icon: PluginIcon,
      intlLabel: { id: `${PLUGIN_ID}.menu.label`, defaultMessage: 'Excel Export' },
      permissions: PERMISSIONS.access,
      Component: async () => {
        const { App } = await import('./pages/App.jsx');
        return App;
      },
    });

    app.createSettingSection(
      {
        id: SETTINGS_SECTION_ID,
        intlLabel: { id: `${PLUGIN_ID}.settings.title`, defaultMessage: 'Excel Export' },
      },
      [
        {
          intlLabel: { id: `${PLUGIN_ID}.menu.label`, defaultMessage: 'Excel Export' },
          id: 'excel-export-settings',
          to: PLUGIN_ID,
          permissions: PERMISSIONS.settingsRead,
          Component: async () => {
            const { SettingsRouter } = await import('./pages/SettingsRouter.jsx');
            return SettingsRouter;
          },
        },
      ]
    );

    app.registerPlugin({
      id: PLUGIN_ID,
      initializer: Initializer,
      isReady: false,
      name: PLUGIN_ID,
    });
  },

  async registerTrads({ locales }) {
    return Promise.all(
      locales.map(async (locale) => {
        try {
          const { default: data } = await import(`./translations/${locale}.json`);
          return { data: prefixPluginTranslations(data, PLUGIN_ID), locale };
        } catch {
          return { data: {}, locale };
        }
      })
    );
  },
};
