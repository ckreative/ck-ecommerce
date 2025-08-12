/**
 * ESLint rule to prevent direct Table component imports in Pages
 * Forces use of TableTemplate for consistency
 */

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow direct Table component imports in Pages directory',
      category: 'Best Practices',
      recommended: true
    },
    messages: {
      noDirectTableImports: 'Direct Table component imports are not allowed in Pages. Use TableTemplate from @/templates instead.',
      useTableTemplate: 'Replace with: import { TableTemplate } from \'@/templates\''
    },
    fixable: 'code',
    schema: []
  },

  create(context) {
    // Check if we're in a Pages directory file
    const filename = context.getFilename();
    const isPageFile = filename.includes('/Pages/') || filename.includes('\\Pages\\');
    
    if (!isPageFile) {
      return {};
    }

    const forbiddenTableComponents = [
      'Table',
      'TableHead', 
      'TableBody',
      'TableRow',
      'TableHeader',
      'TableCell'
    ];

    return {
      ImportDeclaration(node) {
        // Check if importing from catalyst/table
        if (node.source.value === '@/catalyst/table') {
          const importedComponents = node.specifiers
            .filter(spec => spec.type === 'ImportSpecifier')
            .map(spec => spec.imported.name);

          const hasForbiddenImport = importedComponents.some(name => 
            forbiddenTableComponents.includes(name)
          );

          if (hasForbiddenImport) {
            context.report({
              node,
              messageId: 'noDirectTableImports',
              fix(fixer) {
                // Suggest replacement with TableTemplate import
                const hasOtherImports = node.specifiers.some(spec => 
                  !forbiddenTableComponents.includes(spec.imported.name)
                );

                if (!hasOtherImports) {
                  // Replace entire import
                  return fixer.replaceText(
                    node,
                    "import { TableTemplate } from '@/templates'"
                  );
                } else {
                  // Remove only the forbidden imports
                  const allowedSpecs = node.specifiers
                    .filter(spec => !forbiddenTableComponents.includes(spec.imported.name))
                    .map(spec => spec.imported.name)
                    .join(', ');

                  return [
                    fixer.replaceText(
                      node,
                      `import { ${allowedSpecs} } from '@/catalyst/table'`
                    ),
                    fixer.insertTextAfter(
                      node,
                      "\nimport { TableTemplate } from '@/templates'"
                    )
                  ];
                }
              }
            });
          }
        }

        // Also check for direct imports from table.jsx/table.tsx
        if (node.source.value.endsWith('/table') || 
            node.source.value.endsWith('/table.jsx') ||
            node.source.value.endsWith('/table.tsx')) {
          context.report({
            node,
            messageId: 'noDirectTableImports',
            fix(fixer) {
              return fixer.replaceText(
                node,
                "import { TableTemplate } from '@/templates'"
              );
            }
          });
        }
      },

      // Check for JSX usage of forbidden components
      JSXOpeningElement(node) {
        if (forbiddenTableComponents.includes(node.name.name)) {
          context.report({
            node,
            messageId: 'noDirectTableImports',
            suggest: [{
              messageId: 'useTableTemplate',
              fix(fixer) {
                // Can't auto-fix JSX usage, just report it
                return null;
              }
            }]
          });
        }
      }
    };
  }
};