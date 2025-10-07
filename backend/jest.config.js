module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/?(*.)+(test).[jt]s'],
  collectCoverage: false,
  collectCoverageFrom: [
    'middleware/**/*.js',
    'routes/**/*.js',
    'services/**/*.js'
  ],
  coverageDirectory: '<rootDir>/coverage',
  setupFilesAfterEnv: [],
  moduleDirectories: ['node_modules', '<rootDir>'],
  verbose: true,
};
