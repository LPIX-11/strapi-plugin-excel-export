/**
 * @file Admin-side mirror of the server RBAC actions. Permission specs are
 * passed verbatim to `app.addMenuLink` / `app.addSettingsLink` and to
 * `useRBAC` hooks inside pages.
 */
import { PLUGIN_ID } from './pluginId.js';

const fqn = (uid) => `plugin::${PLUGIN_ID}.${uid}`;

export const PERMISSIONS = Object.freeze({
  access: [{ action: fqn('access'), subject: null }],
  exportRun: [{ action: fqn('export.run'), subject: null }],
  settingsRead: [{ action: fqn('settings.read'), subject: null }],
  settingsCreate: [{ action: fqn('settings.create'), subject: null }],
  settingsUpdate: [{ action: fqn('settings.update'), subject: null }],
  settingsDelete: [{ action: fqn('settings.delete'), subject: null }],
  auditRead: [{ action: fqn('audit.read'), subject: null }],
});
