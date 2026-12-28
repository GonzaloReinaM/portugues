import tseslint from 'typescript-eslint';

/** Cada capa importa solo de las suyas. Lo que no está en la lista se para, también en carpetas nuevas. */
const solo = (permitido, motivo) => ({
  'no-restricted-imports': ['error', { patterns: [{ regex: `^(?!${permitido})`, message: motivo }] }],
});

const HTML = 'El texto se pinta como texto, nunca como HTML.';
const TEXTO = 'Los textos van en src/i18n/es.json.';
const COLOR = 'Los colores van en las variables de src/ui/estilos.css.';
const LETRAS = '[A-Za-zÀ-ÿ]';
const VISIBLE = '/^(textContent|innerText|placeholder|ariaLabel|ariaDescription|title|alt|label)$/';
const POR_NODO = '/^(append|prepend|before|after|replaceChildren|replaceWith|createTextNode)$/';

/** Un texto escrito tal cual, solo, dentro de una plantilla o en una condición, en el sitio dado. */
const textoEn = (sitio, campo = '') => [
  `${sitio} > Literal${campo}[value=/${LETRAS}/]`,
  `${sitio} > TemplateLiteral${campo} > TemplateElement[value.raw=/${LETRAS}/]`,
  `${sitio} > :matches(ConditionalExpression, LogicalExpression)${campo} > Literal[value=/${LETRAS}/]`,
].map((selector) => ({ selector, message: TEXTO }));

const EN_PANTALLA = [
  ...textoEn(`Property[key.name=${VISIBLE}]`, '.value'),
  ...textoEn(`AssignmentExpression[left.property.name=${VISIBLE}]`, '.right'),
  ...textoEn(`CallExpression[callee.property.name=${POR_NODO}]`, '.arguments'),
  ...textoEn("CallExpression[callee.name='boton']", '.arguments:first-child'),
  ...textoEn("CallExpression[callee.name='el']", '.arguments:not(:first-child)'),
  { selector: "CallExpression[callee.property.name='setAttribute'] > Literal.arguments[value=/^(aria-label|title|placeholder|alt|style)$/]", message: TEXTO },
  // Una frase guardada en una variable también es un texto suelto.
  { selector: 'Literal[value=/[¿¡À-ÿ]|^[A-Z][a-z]+( |$)|[a-z] [a-z]+ [a-z]/]', message: TEXTO },
  { selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b|\\b(rgb|hsl|oklch)a?\\(/]', message: COLOR },
  { selector: "MemberExpression[property.name=/^(style|cssText)$/], Property[key.name='style']", message: COLOR },
];
const SIN_HTML = [
  { selector: 'MemberExpression[property.name=/^(innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe|createContextualFragment)$/]', message: HTML },
  { selector: 'Property[key.name=/^(innerHTML|outerHTML|srcdoc)$/]', message: HTML },
];

export default tseslint.config(
  { ignores: ['dist', 'src/generado', 'test-results', 'dev-dist', 'e2e/versiones'] },
  // Una regla no se apaga con un comentario.
  { linterOptions: { noInlineConfig: true } },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      'max-lines': ['error', 300],
      'no-empty': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': ['error', ...SIN_HTML],
    },
  },
  {
    files: ['src/{app,features,ui}/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...SIN_HTML, ...EN_PANTALLA] },
  },
  {
    files: ['**/*.test.ts', '**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'CallExpression MemberExpression[object.name=/^(it|test|describe)$/][property.name=/^(skip|only|todo|fixme|fails)$/]',
        message: 'Una prueba no se salta ni se deja sola.',
      }],
    },
  },
  { files: ['src/core/**'], rules: solo('\\./|vitest$', 'core no sabe de pantallas ni de la base de datos') },
  { files: ['src/storage/**'], rules: solo('\\./|\\.\\./core/|idb$|vitest$|fake-indexeddb/', 'storage solo conoce core') },
  { files: ['src/i18n/**'], rules: solo('\\./', 'los textos no dependen de nada') },
  { files: ['src/ui/**'], rules: solo('\\./|\\.\\./(core|i18n)/', 'ui solo conoce core y los textos') },
  {
    files: ['src/features/**'],
    rules: solo('\\./|\\.\\./\\.\\./(core|ui|i18n|storage)/', 'una función no importa de otra: lo común va en ui o core'),
  },
);
