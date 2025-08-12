#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const glob = require('glob');

class InventoryLoader {
  constructor(projectRoot = process.cwd()) {
    this.projectRoot = projectRoot;
    this.inventory = {
      timestamp: new Date().toISOString(),
      backend: {
        models: [],
        controllers: [],
        services: [],
        repositories: [],
        policies: [],
        requests: [],
        resources: [],
        migrations: [],
        routes: []
      },
      frontend: {
        pages: [],
        components: [],
        layouts: [],
        hooks: [],
        utils: [],
        types: [],
        schemas: []
      },
      tests: {
        unit: [],
        feature: [],
        component: []
      },
      database: {
        tables: [],
        indexes: [],
        relations: []
      }
    };
  }

  async load() {
    await Promise.all([
      this.loadBackend(),
      this.loadFrontend(),
      this.loadTests(),
      this.loadDatabase()
    ]);
    return this.inventory;
  }

  async loadBackend() {
    // Models
    this.inventory.backend.models = this.scanFiles('app/Models/**/*.php')
      .map(file => this.parsePhpClass(file, 'model'));

    // Controllers
    this.inventory.backend.controllers = this.scanFiles('app/Http/Controllers/**/*.php')
      .map(file => this.parsePhpClass(file, 'controller'));

    // Services
    this.inventory.backend.services = this.scanFiles('app/Services/**/*.php')
      .map(file => this.parsePhpClass(file, 'service'));

    // Repositories
    this.inventory.backend.repositories = this.scanFiles('app/Repositories/**/*.php')
      .map(file => this.parsePhpClass(file, 'repository'));

    // Policies
    this.inventory.backend.policies = this.scanFiles('app/Policies/**/*.php')
      .map(file => this.parsePhpClass(file, 'policy'));

    // Form Requests
    this.inventory.backend.requests = this.scanFiles('app/Http/Requests/**/*.php')
      .map(file => this.parsePhpClass(file, 'request'));

    // API Resources
    this.inventory.backend.resources = this.scanFiles('app/Http/Resources/**/*.php')
      .map(file => this.parsePhpClass(file, 'resource'));

    // Migrations
    this.inventory.backend.migrations = this.scanFiles('database/migrations/*.php')
      .map(file => this.parseMigration(file));

    // Routes
    this.inventory.backend.routes = this.parseRoutes();
  }

  async loadFrontend() {
    // Pages
    this.inventory.frontend.pages = this.scanFiles('resources/js/Pages/**/*.{jsx,tsx}')
      .map(file => this.parseReactComponent(file, 'page'));

    // Components
    this.inventory.frontend.components = this.scanFiles('resources/js/Components/**/*.{jsx,tsx}')
      .map(file => this.parseReactComponent(file, 'component'));

    // Layouts
    this.inventory.frontend.layouts = this.scanFiles('resources/js/Layouts/**/*.{jsx,tsx}')
      .map(file => this.parseReactComponent(file, 'layout'));

    // Hooks
    this.inventory.frontend.hooks = this.scanFiles('resources/js/hooks/**/*.{js,ts}')
      .map(file => this.parseJsModule(file, 'hook'));

    // Utils
    this.inventory.frontend.utils = this.scanFiles('resources/js/lib/**/*.{js,ts}')
      .map(file => this.parseJsModule(file, 'util'));

    // Types
    this.inventory.frontend.types = this.scanFiles('resources/js/types/**/*.ts')
      .map(file => this.parseTypeDefinition(file));

    // Schemas
    this.inventory.frontend.schemas = this.scanFiles('resources/js/schemas/**/*.{js,ts}')
      .map(file => this.parseSchema(file));
  }

  async loadTests() {
    // Unit tests
    this.inventory.tests.unit = this.scanFiles('tests/Unit/**/*.php')
      .map(file => this.parseTest(file, 'unit'));

    // Feature tests
    this.inventory.tests.feature = this.scanFiles('tests/Feature/**/*.php')
      .map(file => this.parseTest(file, 'feature'));

    // Component tests
    this.inventory.tests.component = this.scanFiles('resources/js/**/*.test.{jsx,tsx,js,ts}')
      .map(file => this.parseTest(file, 'component'));
  }

  async loadDatabase() {
    // Parse migration files for schema
    const migrations = this.scanFiles('database/migrations/*.php');
    for (const migration of migrations) {
      const schema = this.parseMigrationSchema(migration);
      if (schema) {
        this.inventory.database.tables.push(...schema.tables);
        this.inventory.database.indexes.push(...schema.indexes);
        this.inventory.database.relations.push(...schema.relations);
      }
    }
  }

  scanFiles(pattern) {
    const fullPattern = path.join(this.projectRoot, pattern);
    return glob.sync(fullPattern).map(file => path.relative(this.projectRoot, file));
  }

  parsePhpClass(file, type) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const namespace = content.match(/namespace\s+([\w\\]+);/)?.[1];
    const className = content.match(/class\s+(\w+)/)?.[1];
    const methods = [...content.matchAll(/public\s+function\s+(\w+)\s*\(/g)].map(m => m[1]);
    
    return {
      file,
      type,
      namespace,
      className,
      fullName: namespace ? `${namespace}\\${className}` : className,
      methods,
      traits: [...content.matchAll(/use\s+([\w\\]+);/g)].map(m => m[1]),
      implements: content.match(/implements\s+([\w\\,\s]+)/)?.[1]?.split(',').map(s => s.trim()) || [],
      extends: content.match(/extends\s+([\w\\]+)/)?.[1]
    };
  }

  parseReactComponent(file, type) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const componentName = path.basename(file, path.extname(file));
    const props = content.match(/interface\s+\w+Props\s*{([^}]+)}/)?.[1];
    const imports = [...content.matchAll(/import\s+.+\s+from\s+['"](.+)['"]/g)].map(m => m[1]);
    
    return {
      file,
      type,
      componentName,
      props: props ? props.split('\n').map(p => p.trim()).filter(Boolean) : [],
      imports,
      hasState: content.includes('useState'),
      hasEffect: content.includes('useEffect'),
      isTypescript: file.endsWith('.tsx') || file.endsWith('.ts')
    };
  }

  parseJsModule(file, type) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const exports = [...content.matchAll(/export\s+(const|function|class)\s+(\w+)/g)].map(m => m[2]);
    
    return {
      file,
      type,
      exports,
      hasDefault: content.includes('export default'),
      imports: [...content.matchAll(/import\s+.+\s+from\s+['"](.+)['"]/g)].map(m => m[1])
    };
  }

  parseTypeDefinition(file) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const types = [...content.matchAll(/export\s+(type|interface)\s+(\w+)/g)].map(m => ({
      kind: m[1],
      name: m[2]
    }));
    
    return {
      file,
      types,
      enums: [...content.matchAll(/export\s+enum\s+(\w+)/g)].map(m => m[1])
    };
  }

  parseSchema(file) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const schemas = [...content.matchAll(/export\s+const\s+(\w+Schema)\s*=/g)].map(m => m[1]);
    
    return {
      file,
      schemas,
      hasZod: content.includes('z.') || content.includes('import { z }')
    };
  }

  parseTest(file, type) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const testCases = type === 'component' 
      ? [...content.matchAll(/(?:it|test|describe)\s*\(['"](.+)['"]/g)].map(m => m[1])
      : [...content.matchAll(/public\s+function\s+(test\w+)/g)].map(m => m[1]);
    
    return {
      file,
      type,
      testCases,
      coverage: null // Would need to parse coverage reports
    };
  }

  parseMigration(file) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const tables = [...content.matchAll(/Schema::create\(['"](\w+)['"]/g)].map(m => m[1]);
    
    return {
      file,
      tables,
      timestamp: file.match(/(\d{4}_\d{2}_\d{2}_\d{6})/)?.[1],
      description: file.match(/\d{4}_\d{2}_\d{2}_\d{6}_(.+)\.php$/)?.[1]
    };
  }

  parseMigrationSchema(file) {
    const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
    const tables = [];
    const indexes = [];
    const relations = [];

    // Parse table creation
    const createMatches = content.matchAll(/Schema::create\(['"](\w+)['"],\s*function\s*\([^)]*\)\s*{([^}]+)}/g);
    for (const match of createMatches) {
      const tableName = match[1];
      const tableContent = match[2];
      
      const columns = [...tableContent.matchAll(/\$table->(\w+)\(['"](\w+)['"]/g)].map(m => ({
        name: m[2],
        type: m[1]
      }));

      tables.push({
        name: tableName,
        columns,
        file
      });

      // Parse indexes
      const indexMatches = tableContent.matchAll(/\$table->(?:index|unique)\(\[?['"](\w+)['"]\]?\)/g);
      for (const indexMatch of indexMatches) {
        indexes.push({
          table: tableName,
          column: indexMatch[1],
          type: tableContent.includes('unique') ? 'unique' : 'index'
        });
      }

      // Parse foreign keys
      const fkMatches = tableContent.matchAll(/\$table->foreign\(['"](\w+)['"]\)->references\(['"](\w+)['"]\)->on\(['"](\w+)['"]\)/g);
      for (const fkMatch of fkMatches) {
        relations.push({
          from_table: tableName,
          from_column: fkMatch[1],
          to_table: fkMatch[3],
          to_column: fkMatch[2]
        });
      }
    }

    return { tables, indexes, relations };
  }

  parseRoutes() {
    const routes = [];
    const routeFiles = this.scanFiles('routes/*.php');
    
    for (const file of routeFiles) {
      const content = fs.readFileSync(path.join(this.projectRoot, file), 'utf8');
      const routeMatches = content.matchAll(/Route::(\w+)\(['"]([^'"]+)['"],\s*\[?([^\]]+)\]?\)/g);
      
      for (const match of routeMatches) {
        routes.push({
          method: match[1].toUpperCase(),
          path: match[2],
          handler: match[3].trim(),
          file,
          middleware: content.match(/middleware\(\[?['"]([^'"]+)['"]\]?\)/)?.[1]
        });
      }
    }
    
    return routes;
  }

  export() {
    return JSON.stringify(this.inventory, null, 2);
  }

  save(outputFile = '.claude/inventory.json') {
    const fullPath = path.join(this.projectRoot, outputFile);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, this.export());
    return fullPath;
  }
}

// CLI usage
if (require.main === module) {
  const loader = new InventoryLoader();
  loader.load().then(() => {
    const outputPath = loader.save();
    console.log(`Inventory saved to: ${outputPath}`);
    console.log('\nSummary:');
    console.log(`- Models: ${loader.inventory.backend.models.length}`);
    console.log(`- Controllers: ${loader.inventory.backend.controllers.length}`);
    console.log(`- Pages: ${loader.inventory.frontend.pages.length}`);
    console.log(`- Components: ${loader.inventory.frontend.components.length}`);
    console.log(`- Tests: ${loader.inventory.tests.unit.length + loader.inventory.tests.feature.length + loader.inventory.tests.component.length}`);
  });
}

module.exports = InventoryLoader;