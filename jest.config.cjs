/**
 * Jest configuration.
 *
 * - Two projects: server (Node) and admin (jsdom + React).
 * - Coverage thresholds enforce STANDARDS.md "test what matters" — concentrated
 *   on services and utils where business logic actually lives.
 */
module.exports = {
  rootDir: '.',
  collectCoverageFrom: [
    'server/src/**/*.js',
    'admin/src/**/*.{js,jsx}',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/tests/**',
    '!**/*.config.{js,cjs}',
  ],
  coverageThreshold: {
    'server/src/services/**': { branches: 75, functions: 80, lines: 80, statements: 80 },
    'server/src/utils/**': { branches: 75, functions: 80, lines: 80, statements: 80 },
    global: { branches: 50, functions: 60, lines: 60, statements: 60 },
  },
  projects: [
    {
      displayName: 'server',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/server/tests/**/*.test.js'],
      transform: { '^.+\\.js$': 'babel-jest' },
    },
    {
      displayName: 'admin',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/admin/tests/**/*.test.{js,jsx}'],
      transform: { '^.+\\.(js|jsx)$': 'babel-jest' },
      setupFilesAfterEnv: ['<rootDir>/admin/tests/setup.js'],
      moduleNameMapper: {
        '\\.(css|less|scss|sass)$': '<rootDir>/admin/tests/__mocks__/style.cjs',
      },
    },
  ],
};
