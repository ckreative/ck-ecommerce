const fs = require('fs')
const path = require('path')

// Load registry to check for exceptions
let registry = null
try {
  const registryPath = path.join(process.cwd(), '.claude/components/registry.json')
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
  }
} catch (e) {
  // Registry not found, will enforce strictly
}

// Common Tailwind class patterns
const tailwindPatterns = [
  /^(m|p)[tlrbxy]?-\d+$/,  // margin/padding
  /^(w|h)-\d+$/,            // width/height
  /^(min|max)-(w|h)-/,      // min/max width/height
  /^(text|bg|border)-/,     // colors
  /^(flex|grid|block|inline)/,  // display
  /^(absolute|relative|fixed|sticky)$/,  // position
  /^(rounded|shadow|opacity)-/,  // effects
  /^(hover|focus|active):/,  // states
  /^(sm|md|lg|xl|2xl):/,    // breakpoints
  /^space-[xy]-/,            // spacing
  /^gap-/,                   // gap
  /^z-\d+$/,                 // z-index
  /^overflow-/,              // overflow
  /^font-/,                  // font
  /^leading-/,               // line-height
  /^tracking-/               // letter-spacing
]

function isTailwindClass(className) {
  return tailwindPatterns.some(pattern => pattern.test(className))
}

function isInRegistryComponent(filename) {
  // Allow Tailwind in registered component files
  return filename.includes('/components/registry/') || 
         filename.includes('/catalyst/')
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow direct Tailwind classes outside of registered components',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      noDirectTailwind: 'Direct Tailwind classes are not allowed. Use a registered component instead. Found: "{{className}}"',
      useComponent: 'Replace Tailwind classes with a registered component that provides this styling.'
    },
    fixable: null,
    schema: []
  },

  create(context) {
    const filename = context.getFilename()
    
    // Skip this rule for registry components and catalyst components
    if (isInRegistryComponent(filename)) {
      return {}
    }

    return {
      JSXAttribute(node) {
        // Check for className attribute
        if (node.name && node.name.name === 'className') {
          let classValue = ''
          
          // Extract the class value
          if (node.value) {
            if (node.value.type === 'Literal') {
              classValue = node.value.value
            } else if (node.value.type === 'JSXExpressionContainer') {
              // Handle template literals and expressions
              if (node.value.expression.type === 'Literal') {
                classValue = node.value.expression.value
              } else if (node.value.expression.type === 'TemplateLiteral') {
                // Check template literal quasis
                node.value.expression.quasis.forEach(quasi => {
                  const classes = quasi.value.raw.split(/\s+/)
                  classes.forEach(cls => {
                    if (cls && isTailwindClass(cls)) {
                      context.report({
                        node,
                        messageId: 'noDirectTailwind',
                        data: { className: cls }
                      })
                    }
                  })
                })
                return // Already reported, skip further processing
              }
            }
          }
          
          // Check if any of the classes are Tailwind utilities
          if (typeof classValue === 'string') {
            const classes = classValue.split(/\s+/)
            classes.forEach(cls => {
              if (cls && isTailwindClass(cls)) {
                context.report({
                  node,
                  messageId: 'noDirectTailwind',
                  data: { className: cls }
                })
              }
            })
          }
        }
      }
    }
  }
}