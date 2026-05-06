/**
 * @file Policy registry. Names here are referenced by route configs as
 * `plugin::strapi-plugin-excel-export.<name>`.
 */
import isConfigAllowed from './is-config-allowed.policy.js';

export default {
  'is-config-allowed': isConfigAllowed,
};
