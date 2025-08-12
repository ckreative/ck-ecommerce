#!/usr/bin/env node

/**
 * Agent Registry - Specialized agent types with focused capabilities
 * Each agent has specific tools and optimized context for its domain
 */

const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

class AgentRegistry {
  constructor() {
    this.agents = new Map();
    this.initializeAgents();
  }

  /**
   * Initialize all specialized agents
   */
  initializeAgents() {
    // Schema & Seeds Agent
    this.registerAgent('schema-seeds', {
      type: 'database',
      capabilities: ['migrations', 'models', 'factories', 'seeders'],
      executor: this.createSchemaAgent(),
      dependencies: [],
      tools: ['read', 'write', 'bash'],
      context: {
        migrationsPath: 'database/migrations',
        modelsPath: 'app/Models',
        factoriesPath: 'database/factories'
      }
    });

    // HTTP/API Agent
    this.registerAgent('http-api', {
      type: 'backend',
      capabilities: ['routes', 'controllers', 'requests', 'resources'],
      executor: this.createHttpAgent(),
      dependencies: ['schema-seeds'],
      tools: ['read', 'write', 'bash'],
      context: {
        routesPath: 'routes',
        controllersPath: 'app/Http/Controllers',
        requestsPath: 'app/Http/Requests'
      }
    });

    // React UI Agent
    this.registerAgent('react-ui', {
      type: 'frontend',
      capabilities: ['components', 'pages', 'layouts'],
      executor: this.createReactAgent(),
      dependencies: ['schema-seeds'],
      tools: ['read', 'write', 'bash'],
      context: {
        componentsPath: 'resources/js/Components',
        pagesPath: 'resources/js/Pages',
        layoutsPath: 'resources/js/Layouts'
      }
    });

    // Forms & Validation Agent
    this.registerAgent('forms-validation', {
      type: 'validation',
      capabilities: ['zod-schemas', 'form-validation', 'accessibility'],
      executor: this.createFormsAgent(),
      dependencies: ['schema-seeds'],
      tools: ['read', 'write'],
      context: {
        schemasPath: 'resources/js/schemas',
        validationPath: 'resources/js/lib/validation'
      }
    });

    // Domain Services Agent
    this.registerAgent('domain-services', {
      type: 'business-logic',
      capabilities: ['services', 'repositories', 'business-rules'],
      executor: this.createDomainAgent(),
      dependencies: ['schema-seeds', 'http-api'],
      tools: ['read', 'write'],
      context: {
        servicesPath: 'app/Services',
        repositoriesPath: 'app/Repositories'
      }
    });

    // Inertia Orchestrator Agent
    this.registerAgent('inertia-orchestrator', {
      type: 'integration',
      capabilities: ['props', 'payloads', 'data-flow'],
      executor: this.createInertiaAgent(),
      dependencies: ['http-api', 'react-ui'],
      tools: ['read', 'write'],
      context: {
        dtosPath: 'app/Http/DTOs',
        transformersPath: 'app/Http/Transformers'
      }
    });

    // Visual QA Agent
    this.registerAgent('visual-qa', {
      type: 'testing',
      capabilities: ['screenshots', 'visual-testing', 'accessibility-check'],
      executor: this.createVisualQAAgent(),
      dependencies: ['react-ui', 'inertia-orchestrator'],
      tools: ['bash', 'read'],
      context: {
        screenshotsPath: '/tmp/screenshots',
        testsPath: 'tests/visual'
      }
    });

    // Product Manager Agent
    this.registerAgent('product-manager', {
      type: 'requirements',
      capabilities: ['prds', 'user-stories', 'acceptance-criteria'],
      executor: this.createProductAgent(),
      dependencies: [],
      tools: ['write'],
      context: {
        docsPath: 'docs/features',
        prdsPath: 'docs/prds'
      }
    });
  }

  /**
   * Register an agent
   */
  registerAgent(name, config) {
    this.agents.set(name, {
      name,
      ...config,
      status: 'idle',
      lastRun: null,
      metrics: {
        totalRuns: 0,
        avgExecutionTime: 0,
        successRate: 100
      }
    });
  }

  /**
   * Get agent by name
   */
  getAgent(name) {
    return this.agents.get(name);
  }

  /**
   * Get all agents
   */
  getAllAgents() {
    return Array.from(this.agents.values());
  }

  /**
   * Get agents by capability
   */
  getAgentsByCapability(capability) {
    return this.getAllAgents().filter(agent => 
      agent.capabilities.includes(capability)
    );
  }

  /**
   * Get agents by type
   */
  getAgentsByType(type) {
    return this.getAllAgents().filter(agent => agent.type === type);
  }

  /**
   * Create Schema & Seeds Agent executor
   */
  createSchemaAgent() {
    return async (context) => {
      const { task } = context;
      const results = {
        migrations: [],
        models: [],
        factories: [],
        seeders: []
      };

      // Parse task for database requirements
      if (task.includes('table') || task.includes('migration')) {
        // Generate migration
        const migrationName = this.extractEntityName(task);
        const migrationFile = await this.generateMigration(migrationName);
        results.migrations.push(migrationFile);
      }

      if (task.includes('model')) {
        // Generate model
        const modelName = this.extractEntityName(task);
        const modelFile = await this.generateModel(modelName);
        results.models.push(modelFile);
      }

      if (task.includes('factory') || task.includes('seed')) {
        // Generate factory
        const factoryName = this.extractEntityName(task);
        const factoryFile = await this.generateFactory(factoryName);
        results.factories.push(factoryFile);
      }

      return results;
    };
  }

  /**
   * Create HTTP/API Agent executor
   */
  createHttpAgent() {
    return async (context) => {
      const { task, previousResults } = context;
      const results = {
        routes: [],
        controllers: [],
        requests: [],
        resources: []
      };

      // Check if we have models from schema agent
      const models = previousResults['schema-seeds']?.models || [];

      // Generate API endpoints for models
      for (const model of models) {
        const controllerFile = await this.generateController(model);
        const routeFile = await this.generateRoute(model);
        const requestFile = await this.generateRequest(model);
        const resourceFile = await this.generateResource(model);

        results.controllers.push(controllerFile);
        results.routes.push(routeFile);
        results.requests.push(requestFile);
        results.resources.push(resourceFile);
      }

      return results;
    };
  }

  /**
   * Create React UI Agent executor
   */
  createReactAgent() {
    return async (context) => {
      const { task, previousResults } = context;
      const results = {
        components: [],
        pages: [],
        layouts: []
      };

      // Check for models from schema agent
      const models = previousResults['schema-seeds']?.models || [];

      // Generate UI components for models
      for (const model of models) {
        if (task.includes('list') || task.includes('table')) {
          const listComponent = await this.generateListComponent(model);
          results.components.push(listComponent);
        }

        if (task.includes('form') || task.includes('create') || task.includes('edit')) {
          const formComponent = await this.generateFormComponent(model);
          results.components.push(formComponent);
        }

        if (task.includes('page')) {
          const page = await this.generatePage(model);
          results.pages.push(page);
        }
      }

      return results;
    };
  }

  /**
   * Create Forms & Validation Agent executor
   */
  createFormsAgent() {
    return async (context) => {
      const { task, previousResults } = context;
      const results = {
        schemas: [],
        validators: [],
        helpers: []
      };

      // Get validation rules from HTTP agent
      const requests = previousResults['http-api']?.requests || [];

      // Generate Zod schemas for each request
      for (const request of requests) {
        const schema = await this.generateZodSchema(request);
        results.schemas.push(schema);
      }

      return results;
    };
  }

  /**
   * Create Domain Services Agent executor
   */
  createDomainAgent() {
    return async (context) => {
      const { task, previousResults } = context;
      const results = {
        services: [],
        repositories: [],
        interfaces: []
      };

      // Get models from schema agent
      const models = previousResults['schema-seeds']?.models || [];

      // Generate services and repositories
      for (const model of models) {
        const service = await this.generateService(model);
        const repository = await this.generateRepository(model);
        const interfaceFile = await this.generateInterface(model);

        results.services.push(service);
        results.repositories.push(repository);
        results.interfaces.push(interfaceFile);
      }

      return results;
    };
  }

  /**
   * Create Inertia Orchestrator Agent executor
   */
  createInertiaAgent() {
    return async (context) => {
      const { previousResults } = context;
      const results = {
        dtos: [],
        transformers: [],
        props: []
      };

      // Connect backend and frontend
      const controllers = previousResults['http-api']?.controllers || [];
      const pages = previousResults['react-ui']?.pages || [];

      // Generate DTOs and transformers
      for (let i = 0; i < controllers.length; i++) {
        const dto = await this.generateDTO(controllers[i]);
        const transformer = await this.generateTransformer(controllers[i]);
        
        results.dtos.push(dto);
        results.transformers.push(transformer);
      }

      return results;
    };
  }

  /**
   * Create Visual QA Agent executor
   */
  createVisualQAAgent() {
    return async (context) => {
      const { previousResults } = context;
      const results = {
        screenshots: [],
        testResults: [],
        issues: []
      };

      // Get pages to test
      const pages = previousResults['react-ui']?.pages || [];

      // Run visual tests
      for (const page of pages) {
        const screenshot = await this.captureScreenshot(page);
        const testResult = await this.runVisualTest(screenshot);
        
        results.screenshots.push(screenshot);
        results.testResults.push(testResult);
        
        if (testResult.issues) {
          results.issues.push(...testResult.issues);
        }
      }

      return results;
    };
  }

  /**
   * Create Product Manager Agent executor
   */
  createProductAgent() {
    return async (context) => {
      const { task } = context;
      const results = {
        prd: null,
        userStories: [],
        acceptanceCriteria: []
      };

      // Generate PRD
      const prd = await this.generatePRD(task);
      results.prd = prd;

      // Generate user stories
      const stories = await this.generateUserStories(task);
      results.userStories = stories;

      // Generate acceptance criteria
      const criteria = await this.generateAcceptanceCriteria(task);
      results.acceptanceCriteria = criteria;

      return results;
    };
  }

  // Helper methods for generating artifacts
  async generateMigration(name) {
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    return `database/migrations/${timestamp}_create_${name}_table.php`;
  }

  async generateModel(name) {
    return `app/Models/${this.capitalize(name)}.php`;
  }

  async generateFactory(name) {
    return `database/factories/${this.capitalize(name)}Factory.php`;
  }

  async generateController(model) {
    const name = path.basename(model, '.php');
    return `app/Http/Controllers/${name}Controller.php`;
  }

  async generateRoute(model) {
    return `routes/api/v1/${this.pluralize(model.toLowerCase())}.php`;
  }

  async generateRequest(model) {
    const name = path.basename(model, '.php');
    return `app/Http/Requests/${name}Request.php`;
  }

  async generateResource(model) {
    const name = path.basename(model, '.php');
    return `app/Http/Resources/${name}Resource.php`;
  }

  async generateListComponent(model) {
    const name = path.basename(model, '.php');
    return `resources/js/Components/${name}List.tsx`;
  }

  async generateFormComponent(model) {
    const name = path.basename(model, '.php');
    return `resources/js/Components/${name}Form.tsx`;
  }

  async generatePage(model) {
    const name = path.basename(model, '.php');
    return `resources/js/Pages/${name}/Index.tsx`;
  }

  async generateZodSchema(request) {
    const name = path.basename(request, 'Request.php').toLowerCase();
    return `resources/js/schemas/${name}.ts`;
  }

  async generateService(model) {
    const name = path.basename(model, '.php');
    return `app/Services/${name}Service.php`;
  }

  async generateRepository(model) {
    const name = path.basename(model, '.php');
    return `app/Repositories/${name}Repository.php`;
  }

  async generateInterface(model) {
    const name = path.basename(model, '.php');
    return `app/Contracts/${name}RepositoryInterface.php`;
  }

  async generateDTO(controller) {
    const name = path.basename(controller, 'Controller.php');
    return `app/Http/DTOs/${name}DTO.php`;
  }

  async generateTransformer(controller) {
    const name = path.basename(controller, 'Controller.php');
    return `app/Http/Transformers/${name}Transformer.php`;
  }

  async captureScreenshot(page) {
    const name = path.basename(page, '.tsx');
    return `/tmp/screenshots/${name}.png`;
  }

  async runVisualTest(screenshot) {
    return {
      screenshot,
      passed: true,
      issues: []
    };
  }

  async generatePRD(task) {
    return `docs/prds/prd-${Date.now()}.md`;
  }

  async generateUserStories(task) {
    return [`As a user, I want to ${task}`];
  }

  async generateAcceptanceCriteria(task) {
    return [`Given the user is authenticated, when they ${task}, then the system should respond`];
  }

  // Utility methods
  extractEntityName(task) {
    const match = task.match(/(\w+)\s+(table|model|migration|factory)/i);
    return match ? match[1].toLowerCase() : 'entity';
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  pluralize(str) {
    return str.endsWith('y') ? str.slice(0, -1) + 'ies' : str + 's';
  }
}

module.exports = AgentRegistry;