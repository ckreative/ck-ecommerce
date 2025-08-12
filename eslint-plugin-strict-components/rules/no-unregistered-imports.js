const fs = require('fs')
const path = require('path')

// Load component registry
let registry = null
let registeredPaths = new Set()
let templatePaths = new Set()

try {
  const registryPath = path.join(process.cwd(), '.claude/components/registry.json')
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
    
    // Build set of registered component paths
    Object.values(registry.components).forEach(component => {
      const importPath = component.path
        .replace('resources/js/', '@/')
        .replace('.tsx', '')
        .replace('.jsx', '')
      registeredPaths.add(importPath)
    })
    
    // Build set of template paths
    Object.values(registry.templates).forEach(template => {
      const importPath = template.path
        .replace('resources/js/', '@/')
        .replace('.tsx', '')
        .replace('.jsx', '')
      templatePaths.add(importPath)
    })
  }
} catch (e) {
  console.warn('Component registry not found:', e.message)
}

// Allowed import patterns
const allowedPatterns = [
  /^react/,
  /^@inertiajs/,
  /^@headlessui/,
  /^@heroicons/,
  /^@hookform/,
  /^clsx/,
  /^framer-motion/,
  /^motion/,
  /^zod/,
  /^ziggy/,
  /^@\/lib/,
  /^@\/hooks/,
  /^@\/utils/,
  /^@\/schemas/,
  /^@\/types/,
  /^@\/catalyst/,  // Catalyst components are allowed
  /^@\/Layouts/,    // Layouts are allowed
  /^@\/components\/registry/,  // Registry components
  /^@\/templates/,  // Templates
  /^\./,           // Relative imports
  /^\.\./          // Parent relative imports
]

function isAllowedImport(source) {
  // Check if it matches any allowed pattern
  if (allowedPatterns.some(pattern => pattern.test(source))) {
    return true
  }
  
  // Check if it's a registered component path
  if (registeredPaths.has(source)) {
    return true
  }
  
  // Check if it's a template path
  if (templatePaths.has(source)) {
    return true
  }
  
  // Check if it's importing from components/registry
  if (source.includes('/components/registry')) {
    return true
  }
  
  // Check if it's importing from templates
  if (source.includes('/templates')) {
    return true
  }
  
  return false
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Prevent importing unregistered components',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      unregisteredImport: 'Cannot import from "{{source}}". Components must be registered in the component registry.',
      useRegistry: 'Import registered components from @/components/registry or use a template.'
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
      ImportDeclaration(node) {
        const source = node.source.value
        
        // Check if this is a component import that's not allowed
        if (source.includes('/Components/') && !source.includes('/components/registry')) {
          // This looks like a component import that's not from registry
          if (!isAllowedImport(source)) {
            context.report({
              node,
              messageId: 'unregisteredImport',
              data: {
                source
              }
            })
          }
        }
        
        // Check for direct imports from Pages (not allowed)
        if (source.includes('/Pages/') && !source.includes('types')) {
          context.report({
            node,
            messageId: 'unregisteredImport',
            data: {
              source
            }
          })
        }
      }
    }
  }
}