import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'test/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mjs}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
];
