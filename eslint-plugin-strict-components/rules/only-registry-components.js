const fs = require('fs')
const path = require('path')

// Load component registry
let registry = null
let registeredComponents = new Set()

try {
  const registryPath = path.join(process.cwd(), '.claude/components/registry.json')
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
    
    // Build set of registered component names
    Object.keys(registry.components).forEach(name => {
      registeredComponents.add(name)
      // Also add any named exports
      const component = registry.components[name]
      if (component.exports && component.exports.named) {
        component.exports.named.forEach(exportName => {
          registeredComponents.add(exportName)
        })
      }
    })
  }
} catch (e) {
  console.warn('Component registry not found:', e.message)
}

// HTML elements that are always allowed
const allowedHTMLElements = new Set([
  'div', 'span', 'p', 'a', 'button', 'input', 'form', 'label',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'nav', 'section', 'article', 'header', 'footer',
  'main', 'aside', 'img', 'svg', 'path', 'g', 'circle', 'rect',
  'table', 'thead', 'tbody', 'tr', 'td', 'th'
])

function isAllowedComponent(name) {
  // Check if it's a registered component
  if (registeredComponents.has(name)) {
    return true
  }
  
  // Check if it's an allowed HTML element
  if (allowedHTMLElements.has(name.toLowerCase())) {
    return true
  }
  
  // Check if it's a React built-in
  if (name === 'Fragment' || name === 'Suspense' || name === 'StrictMode') {
    return true
  }
  
  // Check if it's from an allowed library
  if (name.includes('.')) {
    const prefix = name.split('.')[0]
    if (prefix === 'React' || prefix === 'Inertia' || prefix === 'Head') {
      return true
    }
  }
  
  return false
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Only allow components that are registered in the component registry',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      unregisteredComponent: 'Component "{{name}}" is not registered. Add it to .claude/components/registry.json first.',
      useRegisteredComponent: 'Use one of the registered components: {{suggestions}}'
    },
    fixable: null,
    schema: []
  },

  create(context) {
    if (!registry) {
      // If no registry, skip validation
      return {}
    }

    return {
      JSXOpeningElement(node) {
        let componentName = ''
        
        if (node.name.type === 'JSXIdentifier') {
          componentName = node.name.name
        } else if (node.name.type === 'JSXMemberExpression') {
          // Handle components like <Component.SubComponent>
          const parts = []
          let current = node.name
          
          while (current.type === 'JSXMemberExpression') {
            parts.unshift(current.property.name)
            current = current.object
          }
          
          if (current.type === 'JSXIdentifier') {
            parts.unshift(current.name)
          }
          
          componentName = parts.join('.')
        }
        
        // Check if component is allowed
        if (componentName && !isAllowedComponent(componentName)) {
          // Suggest similar registered components
          const suggestions = Array.from(registeredComponents)
            .filter(name => name.toLowerCase().includes(componentName.toLowerCase()))
            .slice(0, 3)
            .join(', ')
          
          context.report({
            node,
            messageId: 'unregisteredComponent',
            data: { 
              name: componentName,
              suggestions: suggestions || 'Check registry for available components'
            }
          })
        }
      }
    }
  }
}