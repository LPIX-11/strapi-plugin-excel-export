/**
 * ESLint configuration for @sonatel/strapi-plugin-excel-export.
 *
 * Aligned with the Sonatel engineering standards:
 *   - Pure ES6+ JavaScript (no legacy CommonJS in source).
 *   - Small, focused functions.
 *   - No magic numbers.
 *   - Import order discipline.
 */
module.exports = {
  root: true,
  parserOptions: {
    ecmaVersion: 2024,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  env: {
    node: true,
    browser: true,
    es2024: true,
    jest: true,
  },
  settings: {
    react: { version: '18' },
    'import/resolver': {
      node: { extensions: ['.js', '.jsx', '.json'] },
    },
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:import/recommended',
    'plugin:jest/recommended',
    'prettier',
  ],
  plugins: ['react', 'react-hooks', 'import', 'jest'],
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',

    /* eslint-disable no-magic-numbers */
    'no-magic-numbers': [
      'warn',
      {
        ignore: [-1, 0, 1, 2],
        ignoreArrayIndexes: true,
        enforceConst: true,
        detectObjects: false,
      },
    ],
    'complexity': ['warn', 10],
    'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true }],
    'max-depth': ['warn', 4],
    'max-params': ['warn', 4],
    /* eslint-enable no-magic-numbers */
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    'prefer-const': 'error',
    'no-var': 'error',
    eqeqeq: ['error', 'smart'],

    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
    'import/no-unresolved': 'off',
    'import/extensions': ['error', 'ignorePackages'],
  },
  overrides: [
    {
      files: ['**/*.test.js', '**/*.test.jsx', '**/tests/**/*.js'],
      rules: {
        'no-magic-numbers': 'off',
        'max-lines-per-function': 'off',
      },
    },
    {
      files: ['*.cjs', 'jest.config.cjs', 'babel.config.cjs', '.eslintrc.cjs'],
      env: { node: true },
      parserOptions: { sourceType: 'script' },
      rules: { 'import/no-commonjs': 'off' },
    },
  ],
  ignorePatterns: ['dist/**', 'node_modules/**', 'coverage/**', 'build/**'],
};
