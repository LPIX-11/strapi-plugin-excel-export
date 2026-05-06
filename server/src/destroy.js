/**
 * @file Plugin destroy hook. Reserved for future cleanup; currently a no-op.
 * The leading underscore on the parameter satisfies the unused-vars rule
 * while keeping the Strapi-expected signature.
 */
const destroy = ({ strapi: _strapi }) => {};

export default destroy;
