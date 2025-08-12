#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class TablePatternValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.fixes = [];
  }

  /**
   * Validate a file for correct table pattern usage
   */
  validateFile(filePath) {
    if (!fs.existsSync(filePath)) {
      return { valid: true, errors: [], warnings: [] };
    }

    const content = fs.readFileSync(filePath, 'utf8');
    const filename = path.basename(filePath);
    const isPageFile = filePath.includes('/Pages/') || filePath.includes('\\Pages\\');
    
    this.errors = [];
    this.warnings = [];
    this.fixes = [];

    // Check for direct table imports in Pages
    if (isPageFile && (filename.endsWith('.tsx') || filename.endsWith('.jsx'))) {
      this.checkDirectTableImports(content, filePath);
      this.checkTableComponentUsage(content, filePath);
      this.checkForTableTemplate(content, filePath);
    }

    return {
      valid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings,
      fixes: this.fixes
    };
  }

  /**
   * Check for direct table component imports
   */
  checkDirectTableImports(content, filePath) {
    const forbiddenImports = [
      'Table',
      'TableHead',
      'TableBody', 
      'TableRow',
      'TableHeader',
      'TableCell'
    ];

    // Check for catalyst/table imports
    const catalystImportMatch = content.match(/import\s*{([^}]+)}\s*from\s*['"]@\/catalyst\/table['"]/);
    if (catalystImportMatch) {
      const imports = catalystImportMatch[1].split(',').map(s => s.trim());
      const foundForbidden = imports.filter(imp => forbiddenImports.includes(imp));
      
      if (foundForbidden.length > 0) {
        this.errors.push({
          file: filePath,
          line: this.getLineNumber(content, catalystImportMatch.index),
          message: `Direct table component imports not allowed: ${foundForbidden.join(', ')}`,
          fix: 'Use TableTemplate from @/templates instead'
        });
        
        this.fixes.push({
          file: filePath,
          type: 'replace_import',
          old: catalystImportMatch[0],
          new: "import { TableTemplate } from '@/templates'"
        });
      }
    }
  }

  /**
   * Check for direct usage of table components in JSX
   */
  checkTableComponentUsage(content, filePath) {
    const forbiddenComponents = [
      '<Table>',
      '<Table ',
      '<TableHead>',
      '<TableHead ',
      '<TableBody>',
      '<TableBody ',
      '<TableRow>',
      '<TableRow ',
      '<TableHeader>',
      '<TableHeader ',
      '<TableCell>',
      '<TableCell '
    ];

    forbiddenComponents.forEach(component => {
      if (content.includes(component)) {
        const index = content.indexOf(component);
        const componentName = component.replace(/[<>\s]/g, '');
        
        this.errors.push({
          file: filePath,
          line: this.getLineNumber(content, index),
          message: `Direct usage of ${componentName} component detected`,
          fix: 'Use TableTemplate with column definitions instead'
        });
      }
    });
  }

  /**
   * Check if TableTemplate is being used for list pages
   */
  checkForTableTemplate(content, filePath) {
    const hasTableData = content.includes('.map(') && 
                        (content.includes('TableRow') || content.includes('TableCell'));
    const hasTableTemplate = content.includes('TableTemplate');
    
    if (hasTableData && !hasTableTemplate) {
      this.warnings.push({
        file: filePath,
        message: 'List page detected without TableTemplate usage',
        fix: 'Consider using TableTemplate for consistency'
      });
    }
  }

  /**
   * Auto-fix issues in a file
   */
  async autoFix(filePath) {
    const validation = this.validateFile(filePath);
    
    if (validation.fixes && validation.fixes.length > 0) {
      let content = fs.readFileSync(filePath, 'utf8');
      
      validation.fixes.forEach(fix => {
        if (fix.type === 'replace_import') {
          content = content.replace(fix.old, fix.new);
          
          // Add TableTemplate import if not present
          if (!content.includes("from '@/templates'")) {
            const importIndex = content.indexOf('import');
            const lineEnd = content.indexOf('\n', importIndex);
            content = content.slice(0, lineEnd + 1) + 
                     "import { TableTemplate } from '@/templates';\n" +
                     content.slice(lineEnd + 1);
          }
        }
      });
      
      fs.writeFileSync(filePath, content);
      console.log(`✅ Fixed table pattern issues in ${filePath}`);
      return true;
    }
    
    return false;
  }

  /**
   * Validate all files in a directory
   */
  validateDirectory(dirPath) {
    const results = {
      totalFiles: 0,
      validFiles: 0,
      filesWithErrors: [],
      filesWithWarnings: [],
      allErrors: [],
      allWarnings: []
    };

    const validateRecursive = (dir) => {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          validateRecursive(fullPath);
        } else if (stat.isFile() && (item.endsWith('.tsx') || item.endsWith('.jsx'))) {
          results.totalFiles++;
          
          const validation = this.validateFile(fullPath);
          
          if (validation.valid) {
            results.validFiles++;
          } else {
            results.filesWithErrors.push(fullPath);
            results.allErrors.push(...validation.errors);
          }
          
          if (validation.warnings.length > 0) {
            results.filesWithWarnings.push(fullPath);
            results.allWarnings.push(...validation.warnings);
          }
        }
      });
    };

    if (fs.existsSync(dirPath)) {
      validateRecursive(dirPath);
    }
    
    return results;
  }

  /**
   * Generate validation report
   */
  generateReport(results) {
    console.log('\n' + '═'.repeat(60));
    console.log('📊 Table Pattern Validation Report');
    console.log('═'.repeat(60));
    
    console.log(`\n📁 Files Scanned: ${results.totalFiles}`);
    console.log(`✅ Valid Files: ${results.validFiles}`);
    console.log(`❌ Files with Errors: ${results.filesWithErrors.length}`);
    console.log(`⚠️  Files with Warnings: ${results.filesWithWarnings.length}`);
    
    if (results.allErrors.length > 0) {
      console.log('\n❌ Errors:');
      results.allErrors.forEach(error => {
        console.log(`  ${error.file}:${error.line || '?'}`);
        console.log(`    ${error.message}`);
        console.log(`    Fix: ${error.fix}`);
      });
    }
    
    if (results.allWarnings.length > 0) {
      console.log('\n⚠️  Warnings:');
      results.allWarnings.forEach(warning => {
        console.log(`  ${warning.file}`);
        console.log(`    ${warning.message}`);
        console.log(`    Fix: ${warning.fix}`);
      });
    }
    
    if (results.allErrors.length === 0 && results.allWarnings.length === 0) {
      console.log('\n✅ All files follow correct table patterns!');
    }
    
    console.log('\n' + '═'.repeat(60));
    
    return results.allErrors.length === 0;
  }

  /**
   * Helper to get line number from index
   */
  getLineNumber(content, index) {
    const lines = content.substring(0, index).split('\n');
    return lines.length;
  }
}

// CLI interface
if (require.main === module) {
  const validator = new TablePatternValidator();
  const [command, ...args] = process.argv.slice(2);
  
  switch (command) {
    case 'validate':
      const filePath = args[0];
      if (filePath) {
        const result = validator.validateFile(filePath);
        if (!result.valid) {
          console.log('❌ Validation failed:');
          result.errors.forEach(e => console.log(`  - ${e.message}`));
          process.exit(1);
        } else {
          console.log('✅ File is valid');
        }
      } else {
        console.log('Usage: table-pattern-validator.cjs validate <file>');
      }
      break;
      
    case 'validate-all':
      const dirPath = args[0] || 'resources/js/Pages';
      const results = validator.validateDirectory(dirPath);
      const isValid = validator.generateReport(results);
      process.exit(isValid ? 0 : 1);
      break;
      
    case 'fix':
      const fileToFix = args[0];
      if (fileToFix) {
        const fixed = validator.autoFix(fileToFix);
        if (fixed) {
          console.log('✅ File fixed');
        } else {
          console.log('ℹ️  No fixes needed');
        }
      } else {
        console.log('Usage: table-pattern-validator.cjs fix <file>');
      }
      break;
      
    default:
      console.log('Table Pattern Validator');
      console.log('Usage:');
      console.log('  validate <file>    - Validate a single file');
      console.log('  validate-all [dir] - Validate all files in directory');
      console.log('  fix <file>        - Auto-fix issues in a file');
  }
}

module.exports = TablePatternValidator;