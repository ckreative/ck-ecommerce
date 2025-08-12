const fs = require('fs')
const path = require('path')

// Load registry to get template names
let registry = null
let templateNames = new Set()

try {
  const registryPath = path.join(process.cwd(), '.claude/components/registry.json')
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
    
    // Build set of template names
    Object.keys(registry.templates).forEach(name => {
      templateNames.add(name)
    })
  }
} catch (e) {
  console.warn('Component registry not found:', e.message)
}

function isPageFile(filename) {
  return filename.includes('/Pages/') && filename.endsWith('.tsx')
}

function isUsingTemplate(node) {
  // Check if the return statement contains a template component
  let hasTemplate = false
  
  function checkNode(n) {
    if (!n) return
    
    if (n.type === 'JSXElement' && n.openingElement) {
      const elementName = n.openingElement.name
      if (elementName.type === 'JSXIdentifier') {
        if (templateNames.has(elementName.name)) {
          hasTemplate = true
        }
      }
    }
    
    // Check children
    if (n.children) {
      n.children.forEach(checkNode)
    }
    if (n.argument) {
      checkNode(n.argument)
    }
    if (n.body) {
      if (Array.isArray(n.body)) {
        n.body.forEach(checkNode)
      } else {
        checkNode(n.body)
      }
    }
  }
  
  checkNode(node)
  return hasTemplate
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require pages to use templates instead of direct component composition',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      requireTemplate: 'Pages must use a registered template. Found direct component composition.',
      useTemplate: 'Import and use one of the registered templates: {{templates}}',
      noDirectComposition: 'Page components must return a template, not direct JSX elements.'
    },
    fixable: null,
    schema: []
  },

  create(context) {
    const filename = context.getFilename()
    
    // Only apply to Page files
    if (!isPageFile(filename)) {
      return {}
    }
    
    if (!registry || templateNames.size === 0) {
      // If no registry or templates, skip validation
      return {}
    }

    let hasValidTemplate = false
    let defaultExportNode = null

    return {
      Program(node) {
        // Reset for each file
        hasValidTemplate = false
        defaultExportNode = null
      },

      ImportDeclaration(node) {
        // Check if any template is imported
        if (node.source.value && node.source.value.includes('/templates')) {
          node.specifiers.forEach(spec => {
            if (spec.type === 'ImportSpecifier' && spec.imported) {
              if (templateNames.has(spec.imported.name)) {
                hasValidTemplate = true
              }
            }
          })
        }
      },

      ExportDefaultDeclaration(node) {
        defaultExportNode = node
      },

      'Program:exit'() {
        // Check at the end of the file
        if (defaultExportNode && !hasValidTemplate) {
          // Check if the default export uses a template
          const declaration = defaultExportNode.declaration
          
          if (declaration) {
            if (declaration.type === 'FunctionDeclaration' || 
                declaration.type === 'ArrowFunctionExpression') {
              // Check the function body for template usage
              const body = declaration.body
              
              if (body && !isUsingTemplate(body)) {
                const availableTemplates = Array.from(templateNames).join(', ')
                
                context.report({
                  node: defaultExportNode,
                  messageId: 'requireTemplate',
                  data: {
                    templates: availableTemplates
                  }
                })
              }
            }
          }
        }
      },

      ReturnStatement(node) {
        // Only check returns in page files
        if (!isPageFile(filename)) {
          return
        }

        // Check if returning direct JSX without a template
        if (node.argument && node.argument.type === 'JSXElement') {
          const elementName = node.argument.openingElement.name
          
          if (elementName.type === 'JSXIdentifier') {
            // Check if it's not a template
            if (!templateNames.has(elementName.name)) {
              // Check if it's a div or other HTML element (not allowed as root)
              if (elementName.name.toLowerCase() === elementName.name) {
                context.report({
                  node,
                  messageId: 'noDirectComposition'
                })
              }
            }
          }
        }
      }
    }
  }
}