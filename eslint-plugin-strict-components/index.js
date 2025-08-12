const noInlineStyles = require('./rules/no-inline-styles')
const noDirectTailwind = require('./rules/no-direct-tailwind')
const onlyRegistryComponents = require('./rules/only-registry-components')
const requireTemplateUsage = require('./rules/require-template-usage')
const validateComponentProps = require('./rules/validate-component-props')
const noUnregisteredImports = require('./rules/no-unregistered-imports')
const noDirectTableImports = require('./rules/no-direct-table-imports')

module.exports = {
  rules: {
    'no-inline-styles': noInlineStyles,
    'no-direct-tailwind': noDirectTailwind,
    'only-registry-components': onlyRegistryComponents,
    'require-template-usage': requireTemplateUsage,
    'validate-component-props': validateComponentProps,
    'no-unregistered-imports': noUnregisteredImports,
    'no-direct-table-imports': noDirectTableImports
  },
  configs: {
    recommended: {
      plugins: ['strict-components'],
      rules: {
        'strict-components/no-inline-styles': 'error',
        'strict-components/no-direct-tailwind': 'error',
        'strict-components/only-registry-components': 'error',
        'strict-components/require-template-usage': 'error',
        'strict-components/validate-component-props': 'error',
        'strict-components/no-unregistered-imports': 'error',
        'strict-components/no-direct-table-imports': 'error'
      }
    }
  }
}