/**
 * @file Re-namespaces a translation dictionary so its keys collide with no
 * other plugin's keys. Mirrors the helper Strapi's own plugins ship.
 *
 * @param {Record<string, string>} dictionary
 * @param {string} pluginId
 * @returns {Record<string, string>}
 */
export const prefixPluginTranslations = (dictionary, pluginId) => {
  if (!pluginId) return dictionary;
  return Object.keys(dictionary).reduce((acc, key) => {
    acc[`${pluginId}.${key}`] = dictionary[key];
    return acc;
  }, {});
};
