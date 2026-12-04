import js from '@eslint/js';

export default [
  {
    ignores: ['**/dist/**', '**/node_modules/**'],
  },
  {
    files: ['apps/customer-portal/src/**/*.js'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        browser: true,
        FormData: 'readonly',
        crypto: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        window: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        Blob: 'readonly',
        URL: 'readonly',
        process: 'readonly',
        alert: 'readonly',
        queueMicrotask: 'readonly',
      },
    },
  },
];
