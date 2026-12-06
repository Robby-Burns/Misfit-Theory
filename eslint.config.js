/**
 * ESLint Configuration with Import Boundary Rules (SPEC-001 §17, AC-1.1.3)
 *
 * Enforces:
 * - All LLM/vision calls go through src/lib/ai/* adapters
 * - All database queries go through src/lib/db/* repositories
 * - All storage calls go through src/lib/storage/* adapters
 * - Zero hardcoded secrets
 * - No eval/exec usage
 */

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginNoSecrets from 'eslint-plugin-no-secrets';

export default tseslint.config(
  // Base configs
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Custom rules for import boundaries and security
  {
    name: 'misfit-theory/security-boundaries',
    plugins: {
      'no-secrets': pluginNoSecrets,
    },
    rules: {
      // Secret scanning
      'no-secrets/no-secrets': 'error',

      // No eval/exec (SPEC-001 INV-002)
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',

      // TypeScript strict mode helpers
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',

      // Prevent direct imports of restricted modules (custom no-restricted-imports)
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            // AI provider SDKs only in src/lib/ai
            {
              group: ['openai', '@anthropic-ai/sdk', 'google-auth-library'],
              message:
                'AI provider SDKs must only be imported in src/lib/ai/*. Use the adapter from src/lib/ai/adapter.ts instead.',
            },
            // Vercel Blob only in src/lib/storage
            {
              group: ['@vercel/blob'],
              message:
                'Vercel Blob SDK must only be imported in src/lib/storage/*. Use the storage adapter from src/lib/storage/index.ts instead.',
            },
            // Raw DB clients only in src/lib/db
            {
              group: ['pg', 'postgres', '@neondatabase/serverless'],
              message:
                'Raw PostgreSQL clients must only be imported in src/lib/db/*. Use the repository layer instead.',
            },
            // PGlite only in src/lib/db or tests
            {
              group: ['@electric-sql/pglite'],
              message: 'PGlite must only be imported in src/lib/db/ or test files.',
            },
          ],
        },
      ],
    },
  },

  // Test files - relax some rules
  {
    name: 'misfit-theory/test-files',
    files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-restricted-imports': 'off',
    },
  },

  // Config files
  {
    name: 'misfit-theory/config-files',
    files: ['*.config.*', '*.config.*'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  }
);
