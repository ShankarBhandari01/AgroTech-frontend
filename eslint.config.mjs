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
  {
    // The `.js` config files at the repo root are CommonJS by design — Next, PostCSS and Tailwind
    // all load them with `require`, and they export via `module.exports`. `no-require-imports` is
    // an ES-module rule that eslint-config-next applies to every file, so it flags the one idiom
    // these files are required to use. Turned off for them specifically rather than silenced at the
    // call site, because the rule is wrong about the file type, not about the line.
    files: ['*.config.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];

export default config;
