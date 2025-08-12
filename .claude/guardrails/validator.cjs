#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class GuardrailValidator {
  constructor() {
    this.results = [];
    this.passed = 0;
    this.failed = 0;
  }

  async validate(type = 'all') {
    console.log('🛡️ Running Guardrail Validations...\n');
    
    const validators = {
      migration: () => this.validateMigrations(),
      security: () => this.validateSecurity(),
      tests: () => this.validateTests(),
      lint: () => this.validateLinting(),
      performance: () => this.validatePerformance(),
      docs: () => this.validateDocumentation()
    };

    if (type === 'all') {
      for (const [name, validator] of Object.entries(validators)) {
        await this.runValidator(name, validator);
      }
    } else if (validators[type]) {
      await this.runValidator(type, validators[type]);
    } else {
      throw new Error(`Unknown validation type: ${type}`);
    }

    this.printSummary();
    return this.failed === 0;
  }

  async runValidator(name, validator) {
    console.log(`📋 ${name.toUpperCase()} Validation`);
    console.log('─'.repeat(40));
    
    try {
      const result = await validator();
      if (result.passed) {
        this.passed++;
        console.log(`✅ ${result.message}\n`);
      } else {
        this.failed++;
        console.log(`❌ ${result.message}`);
        if (result.details) {
          console.log(`   ${result.details}\n`);
        }
      }
      this.results.push({ name, ...result });
    } catch (error) {
      this.failed++;
      console.log(`❌ ${name} validation failed: ${error.message}\n`);
      this.results.push({ name, passed: false, message: error.message });
    }
  }

  validateMigrations() {
    const checks = [];
    
    // Check migration status
    try {
      execSync('php artisan migrate:status', { stdio: 'pipe' });
      checks.push({ name: 'status', passed: true });
    } catch (error) {
      checks.push({ name: 'status', passed: false, error: 'Migration status check failed' });
    }

    // Check for reversible migrations
    const migrationDir = path.join(process.cwd(), 'database/migrations');
    const migrations = fs.readdirSync(migrationDir).filter(f => f.endsWith('.php'));
    
    let missingDown = [];
    for (const migration of migrations) {
      const content = fs.readFileSync(path.join(migrationDir, migration), 'utf8');
      if (!content.includes('public function down()')) {
        missingDown.push(migration);
      }
    }
    
    if (missingDown.length > 0) {
      checks.push({ 
        name: 'reversibility', 
        passed: false, 
        files: missingDown 
      });
    } else {
      checks.push({ name: 'reversibility', passed: true });
    }

    // Check for UUIDs
    let missingUuids = [];
    for (const migration of migrations) {
      const content = fs.readFileSync(path.join(migrationDir, migration), 'utf8');
      if (content.includes('$table->id()') || content.includes('$table->bigIncrements')) {
        missingUuids.push(migration);
      }
    }
    
    if (missingUuids.length > 0) {
      checks.push({ 
        name: 'uuids', 
        passed: false, 
        files: missingUuids 
      });
    } else {
      checks.push({ name: 'uuids', passed: true });
    }

    // Dry run test
    try {
      execSync('php artisan migrate --dry-run', { stdio: 'pipe' });
      checks.push({ name: 'dry-run', passed: true });
    } catch (error) {
      checks.push({ name: 'dry-run', passed: false, error: 'Migration dry-run failed' });
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All migration checks passed'
        : `${failed.length} migration check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error || `${f.files?.length} files`}`).join(', ')
        : null
    };
  }

  validateSecurity() {
    const checks = [];
    
    // Check for policies on controllers
    const controllerDir = path.join(process.cwd(), 'app/Http/Controllers');
    const controllers = this.findFiles(controllerDir, '.php');
    
    let missingAuth = [];
    for (const controller of controllers) {
      const content = fs.readFileSync(controller, 'utf8');
      if (!content.includes('$this->authorize') && !content.includes('middleware') && !content.includes('Controller.php')) {
        missingAuth.push(path.relative(process.cwd(), controller));
      }
    }
    
    if (missingAuth.length > 0) {
      checks.push({ 
        name: 'authorization', 
        passed: false, 
        files: missingAuth 
      });
    } else {
      checks.push({ name: 'authorization', passed: true });
    }

    // Check CSRF protection
    const kernelPath = path.join(process.cwd(), 'app/Http/Kernel.php');
    if (fs.existsSync(kernelPath)) {
      const kernelContent = fs.readFileSync(kernelPath, 'utf8');
      if (kernelContent.includes('VerifyCsrfToken')) {
        checks.push({ name: 'csrf', passed: true });
      } else {
        checks.push({ name: 'csrf', passed: false, error: 'CSRF protection not enabled' });
      }
    }

    // Check for exposed secrets
    const envExample = path.join(process.cwd(), '.env.example');
    if (fs.existsSync(envExample)) {
      const envContent = fs.readFileSync(envExample, 'utf8');
      const hasSecrets = /[A-Za-z0-9]{20,}/.test(envContent);
      if (hasSecrets) {
        checks.push({ name: 'secrets', passed: false, error: 'Potential secrets in .env.example' });
      } else {
        checks.push({ name: 'secrets', passed: true });
      }
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All security checks passed'
        : `${failed.length} security check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error || `${f.files?.length} files`}`).join(', ')
        : null
    };
  }

  validateTests() {
    const checks = [];
    
    // Check PHP test coverage
    try {
      const output = execSync('php artisan test --coverage --min=70', { stdio: 'pipe' }).toString();
      const coverageMatch = output.match(/Total Coverage:\s+(\d+)%/);
      const coverage = coverageMatch ? parseInt(coverageMatch[1]) : 0;
      
      if (coverage >= 70) {
        checks.push({ name: 'php-coverage', passed: true, coverage });
      } else {
        checks.push({ name: 'php-coverage', passed: false, coverage, error: `Coverage ${coverage}% below 70%` });
      }
    } catch (error) {
      // If coverage fails, at least check if tests pass
      try {
        execSync('php artisan test', { stdio: 'pipe' });
        checks.push({ name: 'php-tests', passed: true });
      } catch (testError) {
        checks.push({ name: 'php-tests', passed: false, error: 'PHP tests failed' });
      }
    }

    // Check JS test coverage
    try {
      const output = execSync('npm test -- --coverage', { stdio: 'pipe' }).toString();
      checks.push({ name: 'js-tests', passed: true });
    } catch (error) {
      checks.push({ name: 'js-tests', passed: false, error: 'JavaScript tests failed' });
    }

    // Check for test files
    const testDirs = [
      'tests/Unit',
      'tests/Feature',
      'resources/js/**/__tests__'
    ];
    
    let totalTests = 0;
    for (const dir of testDirs) {
      const pattern = dir.includes('**') ? dir : `${dir}/**/*Test.php`;
      const tests = this.findFiles(process.cwd(), pattern);
      totalTests += tests.length;
    }
    
    if (totalTests < 10) {
      checks.push({ name: 'test-count', passed: false, error: `Only ${totalTests} test files found` });
    } else {
      checks.push({ name: 'test-count', passed: true, count: totalTests });
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All test checks passed'
        : `${failed.length} test check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error}`).join(', ')
        : null
    };
  }

  validateLinting() {
    const checks = [];
    
    // PHP linting with PHPStan
    try {
      execSync('./vendor/bin/phpstan analyse --level=6', { stdio: 'pipe' });
      checks.push({ name: 'phpstan', passed: true });
    } catch (error) {
      checks.push({ name: 'phpstan', passed: false, error: 'PHPStan analysis failed' });
    }

    // JavaScript linting with ESLint
    try {
      execSync('npm run lint', { stdio: 'pipe' });
      checks.push({ name: 'eslint', passed: true });
    } catch (error) {
      checks.push({ name: 'eslint', passed: false, error: 'ESLint validation failed' });
    }

    // Check for no inline styles
    const jsxFiles = this.findFiles(path.join(process.cwd(), 'resources/js'), '.jsx')
      .concat(this.findFiles(path.join(process.cwd(), 'resources/js'), '.tsx'));
    
    let inlineStyles = [];
    for (const file of jsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('style={{') || content.includes('style={ {')) {
        inlineStyles.push(path.relative(process.cwd(), file));
      }
    }
    
    if (inlineStyles.length > 0) {
      checks.push({ 
        name: 'inline-styles', 
        passed: false, 
        files: inlineStyles,
        error: `${inlineStyles.length} files with inline styles`
      });
    } else {
      checks.push({ name: 'inline-styles', passed: true });
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All linting checks passed'
        : `${failed.length} linting check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error}`).join(', ')
        : null
    };
  }

  validatePerformance() {
    const checks = [];
    
    // Check for N+1 queries (look for missing eager loading)
    const models = this.findFiles(path.join(process.cwd(), 'app/Models'), '.php');
    let missingEagerLoad = [];
    
    for (const model of models) {
      const content = fs.readFileSync(model, 'utf8');
      const hasRelations = content.includes('belongsTo') || content.includes('hasMany') || content.includes('belongsToMany');
      const hasEagerLoad = content.includes('$with') || content.includes('protected $with');
      
      if (hasRelations && !hasEagerLoad) {
        missingEagerLoad.push(path.basename(model));
      }
    }
    
    if (missingEagerLoad.length > 0) {
      checks.push({ 
        name: 'eager-loading', 
        passed: false, 
        files: missingEagerLoad,
        error: `${missingEagerLoad.length} models without eager loading`
      });
    } else {
      checks.push({ name: 'eager-loading', passed: true });
    }

    // Check for pagination
    const controllers = this.findFiles(path.join(process.cwd(), 'app/Http/Controllers'), '.php');
    let missingPagination = [];
    
    for (const controller of controllers) {
      const content = fs.readFileSync(controller, 'utf8');
      if (content.includes('->get()') && content.includes('index') && !content.includes('->paginate')) {
        missingPagination.push(path.basename(controller));
      }
    }
    
    if (missingPagination.length > 0) {
      checks.push({ 
        name: 'pagination', 
        passed: false, 
        files: missingPagination,
        error: `${missingPagination.length} controllers without pagination`
      });
    } else {
      checks.push({ name: 'pagination', passed: true });
    }

    // Check bundle size
    const distPath = path.join(process.cwd(), 'public/build/assets');
    if (fs.existsSync(distPath)) {
      const files = fs.readdirSync(distPath);
      const jsFiles = files.filter(f => f.endsWith('.js'));
      let largeBundles = [];
      
      for (const file of jsFiles) {
        const stats = fs.statSync(path.join(distPath, file));
        const sizeInKb = stats.size / 1024;
        if (sizeInKb > 500) {
          largeBundles.push({ file, size: Math.round(sizeInKb) });
        }
      }
      
      if (largeBundles.length > 0) {
        checks.push({ 
          name: 'bundle-size', 
          passed: false, 
          files: largeBundles,
          error: `${largeBundles.length} bundles over 500KB`
        });
      } else {
        checks.push({ name: 'bundle-size', passed: true });
      }
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All performance checks passed'
        : `${failed.length} performance check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error}`).join(', ')
        : null
    };
  }

  validateDocumentation() {
    const checks = [];
    
    // Check for README
    if (fs.existsSync(path.join(process.cwd(), 'README.md'))) {
      checks.push({ name: 'readme', passed: true });
    } else {
      checks.push({ name: 'readme', passed: false, error: 'README.md not found' });
    }

    // Check for feature docs
    const docsDir = path.join(process.cwd(), 'docs/features');
    if (fs.existsSync(docsDir)) {
      const docs = fs.readdirSync(docsDir).filter(f => f.endsWith('.md'));
      if (docs.length > 0) {
        checks.push({ name: 'feature-docs', passed: true, count: docs.length });
      } else {
        checks.push({ name: 'feature-docs', passed: false, error: 'No feature documentation found' });
      }
    } else {
      checks.push({ name: 'feature-docs', passed: false, error: 'docs/features directory not found' });
    }

    // Check for API documentation
    const apiDocsPath = path.join(process.cwd(), 'docs/api');
    if (fs.existsSync(apiDocsPath)) {
      checks.push({ name: 'api-docs', passed: true });
    } else {
      // At least check for OpenAPI spec
      const openApiPath = path.join(process.cwd(), 'openapi.yaml');
      if (fs.existsSync(openApiPath)) {
        checks.push({ name: 'api-docs', passed: true });
      } else {
        checks.push({ name: 'api-docs', passed: false, error: 'No API documentation found' });
      }
    }

    const failed = checks.filter(c => !c.passed);
    return {
      passed: failed.length === 0,
      message: failed.length === 0 
        ? 'All documentation checks passed'
        : `${failed.length} documentation check(s) failed`,
      details: failed.length > 0 
        ? failed.map(f => `${f.name}: ${f.error}`).join(', ')
        : null
    };
  }

  findFiles(dir, pattern) {
    const files = [];
    
    if (!fs.existsSync(dir)) {
      return files;
    }
    
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules' && item !== 'vendor') {
        files.push(...this.findFiles(fullPath, pattern));
      } else if (stat.isFile() && item.endsWith(pattern)) {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  printSummary() {
    console.log('\n' + '═'.repeat(50));
    console.log('📊 GUARDRAIL VALIDATION SUMMARY');
    console.log('═'.repeat(50));
    
    const total = this.passed + this.failed;
    const percentage = total > 0 ? Math.round((this.passed / total) * 100) : 0;
    
    console.log(`✅ Passed: ${this.passed}`);
    console.log(`❌ Failed: ${this.failed}`);
    console.log(`📈 Success Rate: ${percentage}%`);
    
    if (this.failed === 0) {
      console.log('\n🎉 All guardrails passed! Ready for deployment.');
    } else {
      console.log('\n⚠️ Some guardrails failed. Please fix the issues before proceeding.');
      console.log('\nFailed checks:');
      this.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.name}: ${r.message}`);
      });
    }
    
    console.log('═'.repeat(50));
  }
}

// CLI usage
if (require.main === module) {
  const validator = new GuardrailValidator();
  const type = process.argv[2] || 'all';
  
  validator.validate(type).then(passed => {
    process.exit(passed ? 0 : 1);
  });
}

module.exports = GuardrailValidator;