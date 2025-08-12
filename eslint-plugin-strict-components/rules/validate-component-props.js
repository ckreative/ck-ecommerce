const fs = require('fs')
const path = require('path')

// Load component registry
let registry = null
let componentProps = new Map()

try {
  const registryPath = path.join(process.cwd(), '.claude/components/registry.json')
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
    
    // Build map of component props
    Object.entries(registry.components).forEach(([name, component]) => {
      componentProps.set(name, component.props)
      
      // Also map named exports
      if (component.exports && component.exports.named) {
        component.exports.named.forEach(exportName => {
          componentProps.set(exportName, component.props)
        })
      }
    })
  }
} catch (e) {
  console.warn('Component registry not found:', e.message)
}

function validatePropValue(propDef, value, node, context) {
  // Check enum values
  if (propDef.type === 'enum' && propDef.values) {
    if (value.type === 'Literal') {
      if (!propDef.values.includes(value.value)) {
        context.report({
          node,
          messageId: 'invalidEnumValue',
          data: {
            prop: node.name.name,
            value: value.value,
            allowed: propDef.values.join(', ')
          }
        })
      }
    }
  }
  
  // Check boolean type
  if (propDef.type === 'boolean') {
    if (value.type === 'Literal' && typeof value.value !== 'boolean') {
      context.report({
        node,
        messageId: 'invalidType',
        data: {
          prop: node.name.name,
          expected: 'boolean',
          received: typeof value.value
        }
      })
    }
  }
  
  // Check string type
  if (propDef.type === 'string') {
    if (value.type === 'Literal' && typeof value.value !== 'string') {
      context.report({
        node,
        messageId: 'invalidType',
        data: {
          prop: node.name.name,
          expected: 'string',
          received: typeof value.value
        }
      })
    }
  }
  
  // Check number type
  if (propDef.type === 'number') {
    if (value.type === 'Literal' && typeof value.value !== 'number') {
      context.report({
        node,
        messageId: 'invalidType',
        data: {
          prop: node.name.name,
          expected: 'number',
          received: typeof value.value
        }
      })
    }
  }
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Validate component props against registry definitions',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      unknownProp: 'Unknown prop "{{prop}}" for component "{{component}}". Allowed props: {{allowed}}',
      missingRequired: 'Missing required prop "{{prop}}" for component "{{component}}"',
      invalidEnumValue: 'Invalid value "{{value}}" for prop "{{prop}}". Allowed values: {{allowed}}',
      invalidType: 'Invalid type for prop "{{prop}}". Expected {{expected}}, received {{received}}'
    },
    fixable: null,
    schema: []
  },

  create(context) {
    if (!registry || componentProps.size === 0) {
      // If no registry, skip validation
      return {}
    }

    return {
      JSXOpeningElement(node) {
        let componentName = ''
        
        if (node.name.type === 'JSXIdentifier') {
          componentName = node.name.name
        }
        
        // Skip if not a registered component
        const props = componentProps.get(componentName)
        if (!props) {
          return
        }
        
        // Track which props are provided
        const providedProps = new Set()
        const allowedProps = Object.keys(props)
        
        // Check each attribute
        node.attributes.forEach(attr => {
          if (attr.type === 'JSXAttribute' && attr.name && attr.name.type === 'JSXIdentifier') {
            const propName = attr.name.name
            providedProps.add(propName)
            
            // Skip special props
            if (propName === 'key' || propName === 'ref' || propName === 'children' || propName === 'className') {
              return
            }
            
            // Check if prop is known
            if (!props[propName]) {
              context.report({
                node: attr,
                messageId: 'unknownProp',
                data: {
                  prop: propName,
                  component: componentName,
                  allowed: allowedProps.join(', ')
                }
              })
              return
            }
            
            // Validate prop value
            const propDef = props[propName]
            if (attr.value) {
              if (attr.value.type === 'Literal') {
                validatePropValue(propDef, attr.value, attr, context)
              } else if (attr.value.type === 'JSXExpressionContainer' && attr.value.expression) {
                validatePropValue(propDef, attr.value.expression, attr, context)
              }
            }
          }
        })
        
        // Check for missing required props
        Object.entries(props).forEach(([propName, propDef]) => {
          if (propDef.required && !providedProps.has(propName)) {
            // Special case for children
            if (propName === 'children') {
              // Check if element has children
              if (!node.selfClosing && node.parent && node.parent.children && node.parent.children.length > 0) {
                return // Has children
              }
            }
            
            context.report({
              node,
              messageId: 'missingRequired',
              data: {
                prop: propName,
                component: componentName
              }
            })
          }
        })
      }
    }
  }
}