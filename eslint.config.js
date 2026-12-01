import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import globals from 'globals'

// Только ошибки: стиль оформления кода линтер не трогает
export default [
  { ignores: ['dist/', 'storage/', 'backups/', '**/node_modules/'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: { globals: globals.browser }
  },
  {
    files: ['api/**/*.{js,mjs}', 'config/**/*.js', '*.config.js', 'tests/**/*.mjs'],
    languageOptions: { globals: globals.node }
  },
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      // объекты-композаблы передаются пропсом, и v-model пишет в их поля намеренно
      'vue/no-mutating-props': ['error', { shallowOnly: true }],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }]
    }
  }
]
