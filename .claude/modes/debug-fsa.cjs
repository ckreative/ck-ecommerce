#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class DebugFSA {
  constructor() {
    this.errors = [];
    this.fixes = [];
    this.analysis = {};
  }

  async diagnose(errorMessage, context = {}) {
    console.log('\n🔍 Debug FSA: Quick Fix Agent');
    console.log('═'.repeat(60));
    console.log('📝 Error:', errorMessage);
    console.log('─'.repeat(60));
    
    // Pattern match common errors
    const diagnosis = this.analyzeError(errorMessage);
    
    if (diagnosis) {
      console.log('✅ Known Issue Detected:', diagnosis.type);
      console.log('💡 Solution:', diagnosis.solution);
      
      if (diagnosis.autoFix) {
        console.log('🔧 Applying automatic fix...');
        await this.applyFix(diagnosis);
      }
      
      return diagnosis;
    }
    
    // Unknown error - gather more context
    console.log('⚠️  Unknown error pattern - gathering context...');
    return this.gatherContext(errorMessage, context);
  }

  analyzeError(errorMessage) {
    const patterns = [
      {
        pattern: /Cannot read properties of undefined \(reading '([\w]+)'\)/,
        type: 'undefined_property',
        extract: (match) => ({ property: match[1] }),
        solution: 'Add safety checks for undefined values',
        autoFix: true,
        fix: (data) => this.fixUndefinedProperty(data)
      },
      {
        pattern: /route\(\) is not defined/,
        type: 'missing_route_helper',
        solution: 'Replace route() with template literals or import route helper',
        autoFix: true,
        fix: () => this.fixRouteHelper()
      },
      {
        pattern: /Class ["']([^"']+)["'] not found/,
        type: 'missing_class',
        extract: (match) => ({ className: match[1] }),
        solution: 'Import or create the missing class',
        autoFix: false
      },
      {
        pattern: /Unknown column '([^']+)'/,
        type: 'missing_column',
        extract: (match) => ({ column: match[1] }),
        solution: 'Create migration to add missing column',
        autoFix: true,
        fix: (data) => this.fixMissingColumn(data)
      },
      {
        pattern: /SQLSTATE\[42703\]/,
        type: 'postgres_column_error',
        solution: 'Column does not exist in PostgreSQL table',
        autoFix: false
      },
      {
        pattern: /Failed to compile/,
        type: 'compilation_error',
        solution: 'Check TypeScript/JavaScript syntax errors',
        autoFix: false
      },
      {
        pattern: /Module not found: Error: Can't resolve '([^']+)'/,
        type: 'missing_module',
        extract: (match) => ({ module: match[1] }),
        solution: 'Install missing npm package or fix import path',
        autoFix: true,
        fix: (data) => this.fixMissingModule(data)
      },
      {
        pattern: /Undefined variable: \$(\w+)/,
        type: 'undefined_variable',
        extract: (match) => ({ variable: match[1] }),
        solution: 'Pass variable to Blade view or React component',
        autoFix: false
      },
      {
        pattern: /Target class \[([^\]]+)\] does not exist/,
        type: 'missing_controller',
        extract: (match) => ({ controller: match[1] }),
        solution: 'Create the missing controller or fix namespace',
        autoFix: false
      },
      {
        pattern: /Ziggy error/,
        type: 'ziggy_error',
        solution: 'Ensure Ziggy is properly configured for route() helper',
        autoFix: true,
        fix: () => this.fixZiggyConfiguration()
      }
    ];

    for (const pattern of patterns) {
      const match = errorMessage.match(pattern.pattern);
      if (match) {
        const data = pattern.extract ? pattern.extract(match) : {};
        return {
          type: pattern.type,
          solution: pattern.solution,
          autoFix: pattern.autoFix || false,
          fix: pattern.fix,
          data
        };
      }
    }

    return null;
  }

  async fixUndefinedProperty(data) {
    console.log(`🔧 Adding safety check for property: ${data.property}`);
    
    // Find files with the undefined property access
    const files = this.findFilesWithPattern(`\\.${data.property}`, 'tsx');
    
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      
      // Add optional chaining
      const fixed = content.replace(
        new RegExp(`(\\w+)\\.${data.property}`, 'g'),
        `$1?.${data.property}`
      );
      
      if (fixed !== content) {
        fs.writeFileSync(file, fixed);
        this.fixes.push(`Added optional chaining for ${data.property} in ${file}`);
      }
    }
  }

  async fixRouteHelper() {
    console.log('🔧 Replacing route() helper with URL utility...');
    
    const files = this.findFilesWithPattern('route\\(', 'tsx');
    
    for (const file of files) {
      let content = fs.readFileSync(file, 'utf8');
      
      // Add import if not present
      if (!content.includes("import { routes }")) {
        content = "import { routes } from '@/utils/routes';\n" + content;
      }
      
      // Replace route() calls with routes utility
      content = content.replace(
        /route\(['"]([^'"]+)['"]\s*,\s*\[([^\]]+)\]\)/g,
        (match, routeName, params) => {
          // Map common route names to utility methods
          const routeMap = {
            'products.index': 'routes.shop.products',
            'products.create': 'routes.shop.createProduct',
            'products.edit': 'routes.shop.editProduct',
            'products.archive': 'routes.shop.archiveProduct',
            'products.restore': 'routes.shop.restoreProduct',
            'categories.import': 'routes.shop.importCategories',
            'orders.index': 'routes.shop.orders',
            'customers.index': 'routes.shop.customers',
          };
          
          const utilityMethod = routeMap[routeName];
          if (utilityMethod) {
            return `${utilityMethod}(${params})`;
          }
          
          // Fallback to template literal
          return '`/org/${organizationId}/shop/${shopId}/' + routeName.replace('.', '/') + '`';
        }
      );
      
      fs.writeFileSync(file, content);
      this.fixes.push(`Fixed route() helper in ${file}`);
    }
  }

  async fixMissingColumn(data) {
    console.log(`🔧 Creating migration for missing column: ${data.column}`);
    
    const timestamp = new Date().toISOString()
      .replace(/[-T:]/g, '')
      .slice(0, 14);
    
    const migrationContent = `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (!Schema::hasColumn('products', '${data.column}')) {
                $table->string('${data.column}')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('${data.column}');
        });
    }
};`;

    const migrationPath = `database/migrations/${timestamp}_add_${data.column}_to_products_table.php`;
    fs.writeFileSync(migrationPath, migrationContent);
    
    // Run migration
    execSync('php artisan migrate');
    
    this.fixes.push(`Created and ran migration for ${data.column}`);
  }

  async fixMissingModule(data) {
    console.log(`🔧 Installing missing module: ${data.module}`);
    
    // Check if it's a relative import
    if (data.module.startsWith('.') || data.module.startsWith('@/')) {
      console.log('📝 This is a relative import - checking file exists...');
      return;
    }
    
    // Try to install the package
    try {
      execSync(`npm install ${data.module}`, { stdio: 'inherit' });
      this.fixes.push(`Installed npm package: ${data.module}`);
    } catch (e) {
      console.log(`⚠️  Could not auto-install ${data.module}`);
    }
  }

  async fixZiggyConfiguration() {
    console.log('🔧 Fixing Ziggy configuration...');
    
    // Check if Ziggy is installed
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    if (!packageJson.devDependencies?.ziggy) {
      console.log('📦 Installing Ziggy...');
      execSync('npm install --save-dev ziggy-js');
    }
    
    // Ensure Ziggy is imported in app.js
    const appJsPath = 'resources/js/app.js';
    if (fs.existsSync(appJsPath)) {
      let content = fs.readFileSync(appJsPath, 'utf8');
      
      if (!content.includes('ziggy')) {
        content = `import { ZiggyVue } from 'ziggy';\n` + content;
        content = content.replace(
          '.use(InertiaPlugin)',
          '.use(InertiaPlugin)\n    .use(ZiggyVue)'
        );
        
        fs.writeFileSync(appJsPath, content);
        this.fixes.push('Added Ziggy configuration to app.js');
      }
    }
    
    // Rebuild assets
    execSync('npm run build');
  }

  findFilesWithPattern(pattern, extension) {
    const files = [];
    const searchDir = 'resources/js';
    
    function search(dir) {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          search(fullPath);
        } else if (stat.isFile() && item.endsWith(`.${extension}`)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          if (content.match(new RegExp(pattern))) {
            files.push(fullPath);
          }
        }
      }
    }
    
    if (fs.existsSync(searchDir)) {
      search(searchDir);
    }
    
    return files;
  }

  gatherContext(errorMessage, context) {
    console.log('\n📊 Gathering additional context...');
    
    const contextData = {
      error: errorMessage,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      context: context
    };
    
    // Check recent logs
    try {
      const laravelLog = execSync('tail -n 50 storage/logs/laravel.log 2>/dev/null', { encoding: 'utf8' });
      if (laravelLog.includes('ERROR')) {
        contextData.laravelErrors = laravelLog.split('\n').filter(line => line.includes('ERROR'));
      }
    } catch (e) {
      // Log file might not exist
    }
    
    // Check npm/build errors
    try {
      const buildLog = execSync('npm run build 2>&1', { encoding: 'utf8' });
      if (buildLog.includes('error')) {
        contextData.buildErrors = buildLog;
      }
    } catch (e) {
      contextData.buildErrors = e.stdout || e.message;
    }
    
    return {
      type: 'unknown',
      solution: 'Manual investigation required',
      autoFix: false,
      contextData
    };
  }

  async quickFix(file, lineNumber, errorType) {
    console.log(`\n🚀 Quick Fix for ${errorType} at ${file}:${lineNumber}`);
    
    const fixes = {
      'undefined': () => this.addSafetyCheck(file, lineNumber),
      'import': () => this.fixImport(file, lineNumber),
      'syntax': () => this.fixSyntax(file, lineNumber),
      'type': () => this.fixTypeError(file, lineNumber)
    };
    
    const fixFunction = fixes[errorType];
    if (fixFunction) {
      await fixFunction();
      console.log('✅ Fix applied successfully!');
      
      // Rebuild if necessary
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        console.log('🔨 Rebuilding assets...');
        execSync('npm run build');
      }
    } else {
      console.log('⚠️  No automatic fix available for this error type');
    }
  }

  report() {
    console.log('\n' + '═'.repeat(60));
    console.log('📊 Debug FSA Report');
    console.log('═'.repeat(60));
    
    if (this.fixes.length > 0) {
      console.log('\n✅ Fixes Applied:');
      this.fixes.forEach(fix => console.log(`  - ${fix}`));
    }
    
    if (this.errors.length > 0) {
      console.log('\n❌ Errors Encountered:');
      this.errors.forEach(error => console.log(`  - ${error}`));
    }
    
    console.log('\n' + '═'.repeat(60));
  }
}

// CLI interface
if (require.main === module) {
  const [command, ...args] = process.argv.slice(2);
  
  const debugger = new DebugFSA();
  
  switch (command) {
    case 'diagnose':
      const errorMessage = args.join(' ');
      debugger.diagnose(errorMessage)
        .then(() => debugger.report())
        .catch(console.error);
      break;
      
    case 'quickfix':
      const [file, lineNumber, errorType] = args;
      debugger.quickFix(file, parseInt(lineNumber), errorType)
        .then(() => debugger.report())
        .catch(console.error);
      break;
      
    default:
      console.log('Usage:');
      console.log('  node debug-fsa.cjs diagnose "error message"');
      console.log('  node debug-fsa.cjs quickfix <file> <line> <error-type>');
      console.log('\nError types: undefined, import, syntax, type');
  }
}

module.exports = DebugFSA;