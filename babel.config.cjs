/**
 * Babel config — used by Jest to transform ES modules and JSX during tests only.
 * Production builds go through @strapi/sdk-plugin (pack-up), not Babel.
 */
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
};
