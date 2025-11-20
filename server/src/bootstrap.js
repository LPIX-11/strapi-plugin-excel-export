const bootstrap = async ({ strapi }) => {
  const actions = [
    {
      section: 'plugins',
      displayName: 'Access Export Plugin',
      uid: 'access',
      pluginName: 'strapi-plugin-excel-export',
    },
    // {
    //   section: 'plugins',
    //   displayName: 'View Role Mappings',
    //   uid: 'view-role-mappings',
    //   pluginName: 'strapi-plugin-excel-export',
    // },
    // {
    //   section: 'plugins',
    //   displayName: 'Manage Role Mappings',
    //   uid: 'manage-role-mappings',
    //   pluginName: 'strapi-plugin-excel-export',
    // },
  ]

  await strapi.admin.services.permission.actionProvider.registerMany(actions)
};

export default bootstrap;
