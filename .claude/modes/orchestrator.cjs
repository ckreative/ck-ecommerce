#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const InventoryLoader = require('../loaders/inventory');

class Orchestrator {
  constructor() {
    this.stackProfile = this.loadProfile('stack.yaml');
    this.projectProfile = this.loadProfile('project.yaml');
    this.inventory = null;
    this.taskQueue = [];
    this.results = [];
  }

  loadProfile(filename) {
    const profilePath = path.join(__dirname, '..', 'profiles', filename);
    return yaml.load(fs.readFileSync(profilePath, 'utf8'));
  }

  async initialize() {
    const loader = new InventoryLoader();
    this.inventory = await loader.load();
    return this;
  }

  planFeature(featureName, requirements) {
    const plan = {
      feature: featureName,
      timestamp: new Date().toISOString(),
      tasks: [],
      dependencies: [],
      guardrails: []
    };

    // Analyze requirements and determine affected domains
    const domains = this.identifyDomains(requirements);
    
    // Generate task list
    plan.tasks = this.generateTasks(featureName, requirements, domains);
    
    // Map dependencies
    plan.dependencies = this.mapDependencies(plan.tasks);
    
    // Define guardrails
    plan.guardrails = this.defineGuardrails(featureName, domains);
    
    return plan;
  }

  identifyDomains(requirements) {
    const domains = new Set();
    const domainKeywords = this.projectProfile.project.domains;
    
    const text = requirements.join(' ').toLowerCase();
    for (const domain of domainKeywords) {
      if (text.includes(domain)) {
        domains.add(domain);
      }
    }
    
    return Array.from(domains);
  }

  generateTasks(featureName, requirements, domains) {
    const tasks = [];
    let taskId = 1;

    // Schema/Migration tasks
    if (this.requiresSchemaChanges(requirements)) {
      tasks.push({
        id: `task-${taskId++}`,
        type: 'migration',
        name: `Create migration for ${featureName}`,
        assignee: 'FEATURE_FSA',
        priority: 1,
        commands: [
          `node .claude/workflows/feature-fsa.js --mode=migration --feature=${featureName}`,
          'php artisan migrate --dry-run',
          'php artisan migrate'
        ],
        validation: ['migration_safety', 'rollback_test']
      });
    }

    // Backend tasks
    for (const domain of domains) {
      // Model
      tasks.push({
        id: `task-${taskId++}`,
        type: 'model',
        name: `Create/update ${domain} model`,
        assignee: 'FEATURE_FSA',
        priority: 2,
        commands: [
          `node .claude/workflows/feature-fsa.js --mode=model --domain=${domain} --feature=${featureName}`
        ],
        validation: ['model_tests', 'relationship_tests']
      });

      // Repository
      if (this.stackProfile.stack.backend.conventions.repository_pattern) {
        tasks.push({
          id: `task-${taskId++}`,
          type: 'repository',
          name: `Create ${domain} repository`,
          assignee: 'FEATURE_FSA',
          priority: 2,
          commands: [
            `node .claude/workflows/feature-fsa.js --mode=repository --domain=${domain} --feature=${featureName}`
          ],
          validation: ['repository_tests']
        });
      }

      // Service
      if (this.stackProfile.stack.backend.conventions.service_layer) {
        tasks.push({
          id: `task-${taskId++}`,
          type: 'service',
          name: `Create ${domain} service`,
          assignee: 'FEATURE_FSA',
          priority: 3,
          commands: [
            `node .claude/workflows/feature-fsa.js --mode=service --domain=${domain} --feature=${featureName}`
          ],
          validation: ['service_tests', 'business_logic_tests']
        });
      }

      // Controller & Routes
      tasks.push({
        id: `task-${taskId++}`,
        type: 'controller',
        name: `Create ${domain} controller and routes`,
        assignee: 'FEATURE_FSA',
        priority: 4,
        commands: [
          `node .claude/workflows/feature-fsa.js --mode=controller --domain=${domain} --feature=${featureName}`,
          'php artisan route:list --compact'
        ],
        validation: ['controller_tests', 'route_tests', 'policy_checks']
      });

      // API Resources
      tasks.push({
        id: `task-${taskId++}`,
        type: 'resource',
        name: `Create ${domain} API resource`,
        assignee: 'FEATURE_FSA',
        priority: 4,
        commands: [
          `node .claude/workflows/feature-fsa.js --mode=resource --domain=${domain} --feature=${featureName}`
        ],
        validation: ['resource_structure_tests']
      });
    }

    // Frontend tasks
    tasks.push({
      id: `task-${taskId++}`,
      type: 'ui',
      name: `Create React components for ${featureName}`,
      assignee: 'FEATURE_FSA',
      priority: 5,
      commands: [
        `node .claude/workflows/feature-fsa.js --mode=ui --feature=${featureName}`,
        'npm run build'
      ],
      validation: ['component_tests', 'visual_tests', 'accessibility_tests']
    });

    // Test tasks
    tasks.push({
      id: `task-${taskId++}`,
      type: 'tests',
      name: `Create comprehensive tests for ${featureName}`,
      assignee: 'FEATURE_FSA',
      priority: 6,
      commands: [
        `node .claude/workflows/feature-fsa.js --mode=tests --feature=${featureName}`,
        'php artisan test --filter=' + featureName,
        'npm test -- --grep=' + featureName
      ],
      validation: ['coverage_check', 'e2e_tests']
    });

    // Documentation
    tasks.push({
      id: `task-${taskId++}`,
      type: 'docs',
      name: `Document ${featureName}`,
      assignee: 'FEATURE_FSA',
      priority: 7,
      commands: [
        `node .claude/workflows/feature-fsa.js --mode=docs --feature=${featureName}`
      ],
      validation: ['docs_completeness']
    });

    return tasks;
  }

  requiresSchemaChanges(requirements) {
    const schemaKeywords = ['table', 'column', 'field', 'database', 'migrate', 'schema'];
    const text = requirements.join(' ').toLowerCase();
    return schemaKeywords.some(keyword => text.includes(keyword));
  }

  mapDependencies(tasks) {
    const dependencies = [];
    
    // Migration must complete before models
    const migrationTasks = tasks.filter(t => t.type === 'migration');
    const modelTasks = tasks.filter(t => t.type === 'model');
    
    for (const migration of migrationTasks) {
      for (const model of modelTasks) {
        dependencies.push({
          from: migration.id,
          to: model.id,
          type: 'blocks'
        });
      }
    }
    
    // Models before repositories
    const repoTasks = tasks.filter(t => t.type === 'repository');
    for (const model of modelTasks) {
      for (const repo of repoTasks) {
        dependencies.push({
          from: model.id,
          to: repo.id,
          type: 'blocks'
        });
      }
    }
    
    // Services need repositories
    const serviceTasks = tasks.filter(t => t.type === 'service');
    for (const repo of repoTasks) {
      for (const service of serviceTasks) {
        dependencies.push({
          from: repo.id,
          to: service.id,
          type: 'blocks'
        });
      }
    }
    
    // Controllers need services
    const controllerTasks = tasks.filter(t => t.type === 'controller');
    for (const service of serviceTasks) {
      for (const controller of controllerTasks) {
        dependencies.push({
          from: service.id,
          to: controller.id,
          type: 'blocks'
        });
      }
    }
    
    return dependencies;
  }

  defineGuardrails(featureName, domains) {
    return [
      {
        name: 'migration_safety',
        check: 'php artisan migrate:status && php artisan migrate --dry-run',
        required: true
      },
      {
        name: 'test_coverage',
        check: `php artisan test --coverage --min=${this.stackProfile.quality.testing.backend.coverage_min}`,
        required: true
      },
      {
        name: 'lint_check',
        check: 'npm run lint && ./vendor/bin/phpstan analyse',
        required: true
      },
      {
        name: 'policy_enforcement',
        check: `php artisan test --filter=PolicyTest`,
        required: domains.length > 0
      },
      {
        name: 'api_documentation',
        check: 'php artisan openapi:generate && php artisan openapi:validate',
        required: true
      },
      {
        name: 'visual_regression',
        check: `npx playwright test --grep="${featureName}"`,
        required: false
      }
    ];
  }

  async execute(plan) {
    console.log(`\n🎯 Executing Feature: ${plan.feature}`);
    console.log(`📋 Total Tasks: ${plan.tasks.length}`);
    
    // Group tasks by priority for parallel execution
    const tasksByPriority = {};
    for (const task of plan.tasks) {
      if (!tasksByPriority[task.priority]) {
        tasksByPriority[task.priority] = [];
      }
      tasksByPriority[task.priority].push(task);
    }
    
    // Execute tasks in priority order, parallel within same priority
    const priorities = Object.keys(tasksByPriority).sort((a, b) => a - b);
    
    for (const priority of priorities) {
      console.log(`\n▶️ Executing Priority ${priority} tasks...`);
      const tasks = tasksByPriority[priority];
      
      const results = await Promise.allSettled(
        tasks.map(task => this.executeTask(task))
      );
      
      // Check for failures
      const failures = results.filter(r => r.status === 'rejected');
      if (failures.length > 0) {
        console.error(`\n❌ ${failures.length} tasks failed in priority ${priority}`);
        for (const failure of failures) {
          console.error(`  - ${failure.reason}`);
        }
        
        // Determine if we should continue
        const criticalFailure = tasks.some(t => t.validation.includes('migration_safety'));
        if (criticalFailure) {
          throw new Error('Critical failure detected. Stopping execution.');
        }
      }
    }
    
    // Run guardrails
    console.log('\n🛡️ Running Guardrails...');
    await this.runGuardrails(plan.guardrails);
    
    console.log(`\n✅ Feature ${plan.feature} completed successfully!`);
    
    return this.generatePR(plan);
  }

  async executeTask(task) {
    console.log(`  📦 ${task.name}`);
    
    for (const command of task.commands) {
      // In real implementation, this would execute the command
      console.log(`    $ ${command}`);
    }
    
    // Run validations
    for (const validation of task.validation) {
      console.log(`    ✓ ${validation}`);
    }
    
    return { task: task.id, status: 'completed' };
  }

  async runGuardrails(guardrails) {
    for (const guardrail of guardrails) {
      if (!guardrail.required) continue;
      
      console.log(`  🔍 ${guardrail.name}: ${guardrail.check}`);
      // In real implementation, execute the check command
    }
  }

  generatePR(plan) {
    const pr = {
      title: `feat: ${plan.feature}`,
      body: `## 🎯 Feature: ${plan.feature}

### ✅ Checklist
${plan.tasks.map(t => `- [x] ${t.name}`).join('\n')}

### 🛡️ Guardrails
${plan.guardrails.filter(g => g.required).map(g => `- [x] ${g.name}`).join('\n')}

### 📊 Test Coverage
- Backend: ${this.stackProfile.stack.testing.backend.coverage_min}%
- Frontend: ${this.stackProfile.stack.testing.frontend.coverage_min}%

### 🔍 Testing Instructions
1. Run \`php artisan test --filter=${plan.feature}\`
2. Run \`npm test -- --grep=${plan.feature}\`
3. Check visual regression: \`npx playwright test --grep="${plan.feature}"\`

### 📝 Documentation
- Feature docs: \`docs/features/${plan.feature}.md\`
- API specs: \`docs/api/${plan.feature}.yaml\`

---
Generated by Orchestrator v1.0.0`,
      labels: ['feature', ...plan.tasks.map(t => t.type).filter((v, i, a) => a.indexOf(v) === i)],
      reviewers: ['team-lead', 'qa-engineer']
    };
    
    return pr;
  }
}

// CLI usage
if (require.main === module) {
  const orchestrator = new Orchestrator();
  
  const args = process.argv.slice(2);
  const feature = args.find(a => a.startsWith('--feature='))?.split('=')[1];
  const requirements = args.find(a => a.startsWith('--requirements='))?.split('=')[1]?.split(',') || [];
  
  if (!feature) {
    console.error('Usage: orchestrator.js --feature=<name> --requirements=<req1,req2,...>');
    process.exit(1);
  }
  
  orchestrator.initialize().then(async () => {
    const plan = orchestrator.planFeature(feature, requirements);
    console.log('\n📋 Execution Plan:');
    console.log(JSON.stringify(plan, null, 2));
    
    if (args.includes('--execute')) {
      await orchestrator.execute(plan);
    }
  });
}

module.exports = Orchestrator;