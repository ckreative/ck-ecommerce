const path = require('path')

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow inline styles in JSX',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      noInlineStyles: 'Inline styles are not allowed. Use a registered component from the registry instead.',
      noStyleProp: 'The "style" prop is not allowed. All styling must come from registered components.'
    },
    fixable: null,
    schema: []
  },

  create(context) {
    return {
      JSXAttribute(node) {
        // Check for style attribute
        if (node.name && node.name.name === 'style') {
          context.report({
            node,
            messageId: 'noStyleProp'
          })
        }
      },

      JSXOpeningElement(node) {
        // Check if this is an HTML element with inline styles
        const styleAttr = node.attributes.find(
          attr => attr.type === 'JSXAttribute' && 
                 attr.name && 
                 attr.name.name === 'style'
        )

        if (styleAttr) {
          context.report({
            node: styleAttr,
            messageId: 'noInlineStyles'
          })
        }
      }
    }
  }
}