import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// `next lint` / eslint were installed and scripted, but no config file existed — so linting was a
// no-op that reported success. eslint-config-next 16 ships flat configs directly, so no
// FlatCompat shim is needed.
const config = [
  { ignores: ['.next/**', 'node_modules/**', 'public/cesium/**', 'next-env.d.ts'] },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // The API boundary is still largely untyped (see the `any` count); warn rather than block so
      // the lint run stays useful while that is worked through.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];

export default config;
