import tseslint from 'typescript-eslint';

const prohibido = (grupos, motivo) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: grupos, message: motivo }] }],
});

export default tseslint.config(
  { ignores: ['dist', 'src/generado', 'test-results', 'dev-dist'] },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      'max-lines': ['error', 300],
      'no-empty': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-properties': ['error', { property: 'innerHTML', message: 'El texto se pinta como texto.' }],
    },
  },
  {
    files: ['src/core/**'],
    rules: prohibido(['**/storage/**', '**/features/**', '**/ui/**', '**/app/**', 'idb'], 'core no sabe de pantallas ni de la base de datos'),
  },
  {
    files: ['src/features/**'],
    rules: prohibido(['../estado/*', '../libro/*', '../ejercicios/*', '../ajustes/*', '**/features/**', '**/app/**', 'idb'], 'una función no importa de otra'),
  },
);
