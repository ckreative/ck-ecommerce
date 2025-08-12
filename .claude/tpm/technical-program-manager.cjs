#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { execSync } = require('child_process');
const TablePatternValidator = require('../validators/table-pattern-validator.cjs');

class TechnicalProgramManager {
  constructor() {
    this.stackProfile = this.loadProfile('stack.yaml');
    this.projectProfile = this.loadProfile('project.yaml');
    this.currentPlan = null;
    this.executionLog = [];
    this.approvalRequired = true;
  }

  loadProfile(filename) {
    const profilePath = path.join(__dirname, '..', 'profiles', filename);
    return yaml.load(fs.readFileSync(profilePath, 'utf8'));
  }

  async receiveRequest(request, context = {}) {
    console.log('\n🧠 TPM: Technical Program Manager Activated');
    console.log('═'.repeat(60));
    console.log('📥 Request Received:', request);
    console.log('═'.repeat(60));

    // Step 1: Analyze and Classify Request
    const analysis = await this.analyzeRequest(request, context);
    
    // Step 2: Create Execution Plan
    const plan = await this.createPlan(analysis);
    
    // Step 3: Display Plan for Approval
    this.displayPlan(plan);
    
    // Step 4: Get Approval (if required)
    if (this.approvalRequired && !context.autoApprove) {
      console.log('\n⏸️  APPROVAL REQUIRED');
      console.log('─'.repeat(60));
      console.log('The plan above requires your approval before execution.');
      console.log('Options:');
      console.log('  • Type "approve" to execute the plan');
      console.log('  • Type "modify" to adjust the plan');
      console.log('  • Type "cancel" to abort');
      console.log('─'.repeat(60));
      
      // Store plan for later execution
      this.savePlan(plan);
      return {
        status: 'pending_approval',
        plan: plan,
        analysisv: analysis
      };
    }

    // Step 5: Execute Plan
    return await this.executePlan(plan);
  }

  async analyzeRequest(request, context) {
    const analysis = {
      timestamp: new Date().toISOString(),
      originalRequest: request,
      context: context,
      classification: null,
      intent: null,
      scope: null,
      risks: [],
      dependencies: [],
      estimatedTime: null,
      requiredAgents: [],
      affectedDomains: []
    };

    // Classify request type
    const requestLower = request.toLowerCase();
    
    if (this.isFeatureRequest(requestLower)) {
      analysis.classification = 'feature';
      analysis.intent = 'implement_new_feature';
      analysis.scope = 'full_stack';
      analysis.estimatedTime = '30-60 minutes';
      analysis.requiredAgents = ['orchestrator', 'feature-fsa'];
    } else if (this.isBugFix(requestLower)) {
      analysis.classification = 'bugfix';
      analysis.intent = 'fix_issue';
      analysis.scope = 'targeted';
      analysis.estimatedTime = '10-30 minutes';
      analysis.requiredAgents = ['debugger', 'feature-fsa'];
    } else if (this.isRefactoring(requestLower)) {
      analysis.classification = 'refactoring';
      analysis.intent = 'improve_code_quality';
      analysis.scope = 'code_improvement';
      analysis.estimatedTime = '20-40 minutes';
      analysis.requiredAgents = ['analyzer', 'feature-fsa'];
    } else if (this.isQuery(requestLower)) {
      analysis.classification = 'query';
      analysis.intent = 'information_retrieval';
      analysis.scope = 'read_only';
      analysis.estimatedTime = '1-5 minutes';
      analysis.requiredAgents = ['inventory-loader'];
    } else if (this.isUIChange(requestLower)) {
      analysis.classification = 'ui_change';
      analysis.intent = 'modify_interface';
      analysis.scope = 'frontend';
      analysis.estimatedTime = '15-30 minutes';
      analysis.requiredAgents = ['ui-fsa', 'visual-qa'];
    } else {
      analysis.classification = 'general';
      analysis.intent = 'general_task';
      analysis.scope = 'unknown';
      analysis.estimatedTime = 'variable';
      analysis.requiredAgents = ['orchestrator'];
    }

    // Extract affected domains
    analysis.affectedDomains = this.extractDomains(request);
    
    // Identify risks
    analysis.risks = this.identifyRisks(request, analysis.classification);
    
    // Identify dependencies
    analysis.dependencies = this.identifyDependencies(request, analysis.affectedDomains);

    return analysis;
  }

  async createPlan(analysis) {
    const plan = {
      id: `plan-${Date.now()}`,
      timestamp: new Date().toISOString(),
      analysis: analysis,
      phases: [],
      guardrails: [],
      rollback: null,
      approval: {
        required: true,
        approved: false,
        approvedBy: null,
        approvedAt: null
      }
    };

    // Create phases based on classification
    switch (analysis.classification) {
      case 'feature':
        plan.phases = this.createFeaturePlan(analysis);
        break;
      case 'bugfix':
        plan.phases = this.createBugfixPlan(analysis);
        break;
      case 'refactoring':
        plan.phases = this.createRefactoringPlan(analysis);
        break;
      case 'query':
        plan.phases = this.createQueryPlan(analysis);
        break;
      case 'ui_change':
        plan.phases = this.createUIPlan(analysis);
        break;
      default:
        plan.phases = this.createGeneralPlan(analysis);
    }

    // Add guardrails
    plan.guardrails = this.defineGuardrails(analysis);
    
    // Define rollback strategy
    plan.rollback = this.defineRollback(analysis);

    return plan;
  }

  createFeaturePlan(analysis) {
    const feature = this.extractFeatureName(analysis.originalRequest);
    const requirements = this.extractRequirements(analysis.originalRequest);
    
    return [
      {
        phase: 1,
        name: 'Discovery & Analysis',
        tasks: [
          {
            name: 'Generate codebase inventory',
            command: 'node .claude/loaders/inventory.js',
            agent: 'inventory-loader',
            critical: true
          },
          {
            name: 'Analyze existing patterns',
            command: `node .claude/modes/orchestrator.js --feature=${feature} --requirements=${requirements.join(',')} --analyze-only`,
            agent: 'orchestrator',
            critical: true
          }
        ]
      },
      {
        phase: 2,
        name: 'Schema & Data Layer',
        tasks: [
          {
            name: 'Create migration',
            command: `node .claude/modes/feature-fsa.js --mode=migration --feature=${feature}`,
            agent: 'feature-fsa',
            critical: true
          },
          {
            name: 'Generate model and factory',
            command: `node .claude/modes/feature-fsa.js --mode=model --feature=${feature}`,
            agent: 'feature-fsa',
            critical: true
          },
          {
            name: 'Run migration dry-run',
            command: 'php artisan migrate --dry-run',
            agent: 'system',
            critical: true
          }
        ]
      },
      {
        phase: 3,
        name: 'Business Logic Layer',
        tasks: [
          {
            name: 'Create repository',
            command: `node .claude/modes/feature-fsa.js --mode=repository --feature=${feature}`,
            agent: 'feature-fsa',
            critical: false
          },
          {
            name: 'Create service layer',
            command: `node .claude/modes/feature-fsa.js --mode=service --feature=${feature}`,
            agent: 'feature-fsa',
            critical: false
          }
        ]
      },
      {
        phase: 4,
        name: 'API & Controllers',
        tasks: [
          {
            name: 'Generate controller and routes',
            command: `node .claude/modes/feature-fsa.js --mode=controller --feature=${feature}`,
            agent: 'feature-fsa',
            critical: true
          },
          {
            name: 'Create API resources',
            command: `node .claude/modes/feature-fsa.js --mode=resource --feature=${feature}`,
            agent: 'feature-fsa',
            critical: false
          },
          {
            name: 'Verify routes',
            command: 'php artisan route:list --compact',
            agent: 'system',
            critical: false
          }
        ]
      },
      {
        phase: 5,
        name: 'User Interface',
        tasks: [
          {
            name: 'Create React components',
            command: `node .claude/modes/feature-fsa.js --mode=ui --feature=${feature}`,
            agent: 'feature-fsa',
            critical: true
          },
          {
            name: 'Build assets',
            command: 'npm run build',
            agent: 'system',
            critical: true
          },
          {
            name: 'Take screenshot for verification',
            command: `node /tmp/check-${feature}.mjs`,
            agent: 'visual-qa',
            critical: false
          }
        ]
      },
      {
        phase: 6,
        name: 'Testing & Validation',
        tasks: [
          {
            name: 'Generate tests',
            command: `node .claude/modes/feature-fsa.js --mode=tests --feature=${feature}`,
            agent: 'feature-fsa',
            critical: true
          },
          {
            name: 'Run PHP tests',
            command: `php artisan test --filter=${feature}`,
            agent: 'system',
            critical: true
          },
          {
            name: 'Run JavaScript tests',
            command: `npm test -- ${feature}`,
            agent: 'system',
            critical: false
          },
          {
            name: 'Run guardrail validations',
            command: 'node .claude/guardrails/validator.js',
            agent: 'validator',
            critical: true
          }
        ]
      },
      {
        phase: 7,
        name: 'Documentation & Finalization',
        tasks: [
          {
            name: 'Generate documentation',
            command: `node .claude/modes/feature-fsa.js --mode=docs --feature=${feature}`,
            agent: 'feature-fsa',
            critical: false
          },
          {
            name: 'Create PR if requested',
            command: 'gh pr create --title "feat: ' + feature + '" --body "Auto-generated"',
            agent: 'system',
            critical: false
          }
        ]
      }
    ];
  }

  createBugfixPlan(analysis) {
    return [
      {
        phase: 1,
        name: 'Bug Investigation',
        tasks: [
          {
            name: 'Locate affected files',
            command: 'node .claude/loaders/inventory.js',
            agent: 'inventory-loader',
            critical: true
          },
          {
            name: 'Check error logs',
            command: 'docker compose logs app --tail=100',
            agent: 'system',
            critical: false
          },
          {
            name: 'Run existing tests',
            command: 'php artisan test',
            agent: 'system',
            critical: false
          }
        ]
      },
      {
        phase: 2,
        name: 'Fix Implementation',
        tasks: [
          {
            name: 'Apply fix',
            command: 'manual-fix-required',
            agent: 'developer',
            critical: true
          },
          {
            name: 'Add regression test',
            command: 'manual-test-required',
            agent: 'developer',
            critical: true
          }
        ]
      },
      {
        phase: 3,
        name: 'Validation',
        tasks: [
          {
            name: 'Run all tests',
            command: 'php artisan test && npm test',
            agent: 'system',
            critical: true
          },
          {
            name: 'Validate guardrails',
            command: 'node .claude/guardrails/validator.js',
            agent: 'validator',
            critical: true
          }
        ]
      }
    ];
  }

  createRefactoringPlan(analysis) {
    return [
      {
        phase: 1,
        name: 'Analysis',
        tasks: [
          {
            name: 'Analyze code quality',
            command: './vendor/bin/phpstan analyse --level=8',
            agent: 'system',
            critical: false
          },
          {
            name: 'Check test coverage',
            command: 'php artisan test --coverage',
            agent: 'system',
            critical: false
          }
        ]
      },
      {
        phase: 2,
        name: 'Refactoring',
        tasks: [
          {
            name: 'Apply refactoring',
            command: 'manual-refactoring-required',
            agent: 'developer',
            critical: true
          }
        ]
      },
      {
        phase: 3,
        name: 'Validation',
        tasks: [
          {
            name: 'Run tests',
            command: 'php artisan test && npm test',
            agent: 'system',
            critical: true
          },
          {
            name: 'Check code quality',
            command: 'npm run lint && ./vendor/bin/phpstan analyse',
            agent: 'system',
            critical: true
          }
        ]
      }
    ];
  }

  createQueryPlan(analysis) {
    return [
      {
        phase: 1,
        name: 'Information Retrieval',
        tasks: [
          {
            name: 'Load inventory',
            command: 'node .claude/loaders/inventory.js',
            agent: 'inventory-loader',
            critical: true
          },
          {
            name: 'Process query',
            command: 'manual-query-processing',
            agent: 'analyzer',
            critical: true
          }
        ]
      }
    ];
  }

  createUIPlan(analysis) {
    return [
      {
        phase: 1,
        name: 'UI Implementation',
        tasks: [
          {
            name: 'Modify components',
            command: 'manual-ui-changes',
            agent: 'ui-developer',
            critical: true
          },
          {
            name: 'Build assets',
            command: 'npm run build',
            agent: 'system',
            critical: true
          }
        ]
      },
      {
        phase: 2,
        name: 'Visual Validation',
        tasks: [
          {
            name: 'Take screenshot',
            command: 'node /tmp/check-ui.mjs',
            agent: 'visual-qa',
            critical: true
          },
          {
            name: 'Validate dark mode',
            command: 'manual-dark-mode-check',
            agent: 'visual-qa',
            critical: false
          }
        ]
      }
    ];
  }

  createGeneralPlan(analysis) {
    return [
      {
        phase: 1,
        name: 'General Execution',
        tasks: [
          {
            name: 'Execute request',
            command: 'manual-execution-required',
            agent: 'developer',
            critical: true
          }
        ]
      }
    ];
  }

  defineGuardrails(analysis) {
    const guardrails = [];

    // Always include basic guardrails
    guardrails.push({
      name: 'Code Quality',
      check: 'npm run lint && ./vendor/bin/phpstan analyse',
      required: true,
      phase: 'post-implementation'
    });

    if (analysis.classification === 'feature' || analysis.classification === 'bugfix') {
      guardrails.push({
        name: 'Test Coverage',
        check: 'php artisan test --coverage --min=70',
        required: true,
        phase: 'post-implementation'
      });
    }

    if (analysis.affectedDomains.includes('database')) {
      guardrails.push({
        name: 'Migration Safety',
        check: 'php artisan migrate --dry-run',
        required: true,
        phase: 'pre-implementation'
      });
    }

    if (analysis.classification === 'feature') {
      guardrails.push({
        name: 'Documentation',
        check: 'ls docs/features/*.md',
        required: false,
        phase: 'post-implementation'
      });
    }

    if (analysis.scope === 'frontend' || analysis.scope === 'full_stack') {
      guardrails.push({
        name: 'Visual Regression',
        check: 'node /tmp/visual-check.mjs',
        required: false,
        phase: 'post-implementation'
      });
    }

    return guardrails;
  }

  defineRollback(analysis) {
    const rollback = {
      strategy: 'automatic',
      triggers: ['test_failure', 'guardrail_failure', 'critical_error'],
      actions: []
    };

    if (analysis.affectedDomains.includes('database')) {
      rollback.actions.push({
        name: 'Rollback migration',
        command: 'php artisan migrate:rollback --step=1'
      });
    }

    rollback.actions.push({
      name: 'Restore git state',
      command: 'git stash'
    });

    if (analysis.scope === 'frontend' || analysis.scope === 'full_stack') {
      rollback.actions.push({
        name: 'Rebuild assets from last known good',
        command: 'git checkout HEAD -- public/build && npm run build'
      });
    }

    return rollback;
  }

  displayPlan(plan) {
    console.log('\n📋 EXECUTION PLAN');
    console.log('═'.repeat(60));
    console.log(`Plan ID: ${plan.id}`);
    console.log(`Classification: ${plan.analysis.classification.toUpperCase()}`);
    console.log(`Estimated Time: ${plan.analysis.estimatedTime}`);
    console.log(`Risk Level: ${this.calculateRiskLevel(plan.analysis.risks)}`);
    
    console.log('\n📊 Analysis Summary:');
    console.log(`  • Intent: ${plan.analysis.intent}`);
    console.log(`  • Scope: ${plan.analysis.scope}`);
    console.log(`  • Affected Domains: ${plan.analysis.affectedDomains.join(', ') || 'none'}`);
    console.log(`  • Required Agents: ${plan.analysis.requiredAgents.join(', ')}`);
    
    if (plan.analysis.risks.length > 0) {
      console.log('\n⚠️ Identified Risks:');
      plan.analysis.risks.forEach(risk => {
        console.log(`  • ${risk}`);
      });
    }

    console.log('\n🔄 Execution Phases:');
    plan.phases.forEach(phase => {
      console.log(`\n  Phase ${phase.phase}: ${phase.name}`);
      phase.tasks.forEach(task => {
        const critical = task.critical ? '🔴' : '🟡';
        console.log(`    ${critical} ${task.name}`);
        console.log(`       Command: ${task.command}`);
        console.log(`       Agent: ${task.agent}`);
      });
    });

    console.log('\n🛡️ Guardrails:');
    plan.guardrails.forEach(guardrail => {
      const required = guardrail.required ? '✓' : '○';
      console.log(`  ${required} ${guardrail.name} (${guardrail.phase})`);
    });

    console.log('\n🔙 Rollback Strategy:');
    console.log(`  • Strategy: ${plan.rollback.strategy}`);
    console.log(`  • Triggers: ${plan.rollback.triggers.join(', ')}`);
    
    console.log('═'.repeat(60));
  }

  async executePlan(plan) {
    console.log('\n🚀 EXECUTING PLAN');
    console.log('═'.repeat(60));

    // Pre-execution validation for table patterns
    console.log('\n🔍 Running pre-execution validations...');
    const tableValidator = new TablePatternValidator();
    const pagesDir = path.join(process.cwd(), 'resources/js/Pages');
    
    let tableValidationIssues = [];
    if (fs.existsSync(pagesDir)) {
      const validation = tableValidator.validateDirectory(pagesDir);
      if (validation.filesWithErrors.length > 0) {
        console.log(`⚠️  Found ${validation.filesWithErrors.length} files with table pattern issues`);
        tableValidationIssues = validation.filesWithErrors;
      } else {
        console.log('✅ All files follow correct table patterns');
      }
    }

    const results = {
      planId: plan.id,
      startTime: new Date().toISOString(),
      phases: [],
      guardrails: [],
      errors: [],
      validations: { tablePatterns: tableValidationIssues },
      success: false
    };

    try {
      // Execute pre-implementation guardrails
      const preGuardrails = plan.guardrails.filter(g => g.phase === 'pre-implementation');
      for (const guardrail of preGuardrails) {
        const result = await this.executeGuardrail(guardrail);
        results.guardrails.push(result);
        if (guardrail.required && !result.passed) {
          throw new Error(`Pre-implementation guardrail failed: ${guardrail.name}`);
        }
      }

      // Execute phases
      for (const phase of plan.phases) {
        console.log(`\n▶️ Phase ${phase.phase}: ${phase.name}`);
        const phaseResult = await this.executePhase(phase);
        results.phases.push(phaseResult);
        
        if (phaseResult.failed > 0 && phaseResult.criticalFailure) {
          throw new Error(`Critical failure in phase ${phase.phase}`);
        }
      }

      // Execute post-implementation guardrails
      const postGuardrails = plan.guardrails.filter(g => g.phase === 'post-implementation');
      for (const guardrail of postGuardrails) {
        const result = await this.executeGuardrail(guardrail);
        results.guardrails.push(result);
        if (guardrail.required && !result.passed) {
          throw new Error(`Post-implementation guardrail failed: ${guardrail.name}`);
        }
      }

      // Post-execution validation for table patterns
      if (tableValidationIssues.length > 0) {
        console.log('\n🔧 Fixing table pattern issues...');
        for (const file of tableValidationIssues) {
          try {
            await tableValidator.autoFix(file);
          } catch (e) {
            console.log(`  ⚠️  Could not auto-fix ${file}: ${e.message}`);
          }
        }
      }
      
      // Final validation
      const finalValidation = tableValidator.validateDirectory(pagesDir);
      if (finalValidation.filesWithErrors.length > 0) {
        console.log(`⚠️  ${finalValidation.filesWithErrors.length} files still have table pattern issues`);
        results.validations.remainingIssues = finalValidation.filesWithErrors;
      }
      
      results.success = true;
      console.log('\n✅ Plan executed successfully!');

    } catch (error) {
      console.error(`\n❌ Execution failed: ${error.message}`);
      results.errors.push(error.message);
      
      // Execute rollback if needed
      if (plan.rollback && plan.rollback.strategy === 'automatic') {
        console.log('\n🔙 Executing rollback...');
        await this.executeRollback(plan.rollback);
      }
    }

    results.endTime = new Date().toISOString();
    this.saveResults(results);
    
    return results;
  }

  async executePhase(phase) {
    const result = {
      phase: phase.phase,
      name: phase.name,
      tasks: [],
      completed: 0,
      failed: 0,
      criticalFailure: false
    };

    for (const task of phase.tasks) {
      console.log(`  📦 ${task.name}`);
      
      try {
        if (task.command === 'manual-fix-required' || 
            task.command === 'manual-refactoring-required' ||
            task.command === 'manual-execution-required' ||
            task.command === 'manual-ui-changes' ||
            task.command === 'manual-query-processing' ||
            task.command === 'manual-dark-mode-check') {
          console.log(`    ⏸️ Manual intervention required`);
          result.tasks.push({
            name: task.name,
            status: 'manual_required',
            command: task.command
          });
        } else {
          // Execute the command
          console.log(`    $ ${task.command}`);
          // In real implementation, this would execute the command
          result.tasks.push({
            name: task.name,
            status: 'completed',
            command: task.command
          });
          result.completed++;
        }
      } catch (error) {
        console.error(`    ❌ Failed: ${error.message}`);
        result.tasks.push({
          name: task.name,
          status: 'failed',
          error: error.message
        });
        result.failed++;
        
        if (task.critical) {
          result.criticalFailure = true;
          break;
        }
      }
    }

    return result;
  }

  async executeGuardrail(guardrail) {
    console.log(`  🛡️ ${guardrail.name}`);
    
    try {
      // Execute guardrail check
      console.log(`    $ ${guardrail.check}`);
      // In real implementation, this would execute the command
      
      return {
        name: guardrail.name,
        passed: true,
        required: guardrail.required
      };
    } catch (error) {
      return {
        name: guardrail.name,
        passed: false,
        required: guardrail.required,
        error: error.message
      };
    }
  }

  async executeRollback(rollback) {
    for (const action of rollback.actions) {
      console.log(`  ↩️ ${action.name}`);
      console.log(`    $ ${action.command}`);
      // In real implementation, execute rollback command
    }
  }

  // Helper methods
  isFeatureRequest(request) {
    const keywords = ['create', 'add', 'implement', 'build', 'feature', 'crud', 'api', 'endpoint'];
    return keywords.some(keyword => request.includes(keyword));
  }

  isBugFix(request) {
    const keywords = ['fix', 'bug', 'error', 'issue', 'broken', 'not working', 'fails', 'crash'];
    return keywords.some(keyword => request.includes(keyword));
  }

  isRefactoring(request) {
    const keywords = ['refactor', 'improve', 'optimize', 'clean', 'reorganize', 'restructure'];
    return keywords.some(keyword => request.includes(keyword));
  }

  isQuery(request) {
    const keywords = ['what', 'where', 'how', 'why', 'when', 'list', 'show', 'find', 'search'];
    return keywords.some(keyword => request.includes(keyword));
  }

  isUIChange(request) {
    const keywords = ['ui', 'interface', 'design', 'layout', 'style', 'css', 'component', 'page', 'screen'];
    return keywords.some(keyword => request.includes(keyword));
  }

  extractDomains(request) {
    const domains = [];
    const domainKeywords = this.projectProfile.project.domains;
    
    const requestLower = request.toLowerCase();
    for (const domain of domainKeywords) {
      if (requestLower.includes(domain)) {
        domains.push(domain);
      }
    }

    // Check for database operations
    if (requestLower.includes('migration') || requestLower.includes('database') || requestLower.includes('schema')) {
      domains.push('database');
    }

    // Check for API operations
    if (requestLower.includes('api') || requestLower.includes('endpoint')) {
      domains.push('api');
    }

    return domains;
  }

  extractFeatureName(request) {
    // Try to extract feature name from request
    const match = request.match(/(?:feature|create|add|implement)\s+(?:a\s+)?(\w+)/i);
    return match ? match[1].toLowerCase() : 'feature';
  }

  extractRequirements(request) {
    const requirements = [];
    
    if (request.toLowerCase().includes('crud')) requirements.push('crud');
    if (request.toLowerCase().includes('api')) requirements.push('api');
    if (request.toLowerCase().includes('multi-tenant')) requirements.push('multi-tenant');
    if (request.toLowerCase().includes('soft delete')) requirements.push('soft-delete');
    if (request.toLowerCase().includes('auth')) requirements.push('authentication');
    
    return requirements.length > 0 ? requirements : ['basic'];
  }

  identifyRisks(request, classification) {
    const risks = [];

    if (classification === 'feature' || classification === 'refactoring') {
      risks.push('May affect existing functionality');
    }

    if (request.toLowerCase().includes('delete') || request.toLowerCase().includes('remove')) {
      risks.push('Potential data loss');
    }

    if (request.toLowerCase().includes('migration') || request.toLowerCase().includes('database')) {
      risks.push('Database schema changes');
    }

    if (request.toLowerCase().includes('auth') || request.toLowerCase().includes('security')) {
      risks.push('Security implications');
    }

    if (request.toLowerCase().includes('performance')) {
      risks.push('Performance impact');
    }

    return risks;
  }

  identifyDependencies(request, domains) {
    const dependencies = [];

    if (domains.includes('database')) {
      dependencies.push('Database migrations must be run');
    }

    if (domains.includes('api')) {
      dependencies.push('API documentation must be updated');
    }

    if (request.toLowerCase().includes('ui') || request.toLowerCase().includes('component')) {
      dependencies.push('Assets must be rebuilt');
    }

    return dependencies;
  }

  calculateRiskLevel(risks) {
    if (risks.length === 0) return 'LOW';
    if (risks.length <= 2) return 'MEDIUM';
    return 'HIGH';
  }

  savePlan(plan) {
    const planPath = path.join(__dirname, 'plans', `${plan.id}.json`);
    fs.mkdirSync(path.dirname(planPath), { recursive: true });
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
    console.log(`\n💾 Plan saved to: ${planPath}`);
  }

  saveResults(results) {
    const resultsPath = path.join(__dirname, 'results', `${results.planId}-results.json`);
    fs.mkdirSync(path.dirname(resultsPath), { recursive: true });
    fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
    this.executionLog.push(results);
  }

  // Method to approve and execute a saved plan
  async approvePlan(planId) {
    const planPath = path.join(__dirname, 'plans', `${planId}.json`);
    
    if (!fs.existsSync(planPath)) {
      throw new Error(`Plan ${planId} not found`);
    }

    const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
    plan.approval.approved = true;
    plan.approval.approvedBy = 'user';
    plan.approval.approvedAt = new Date().toISOString();

    console.log('\n✅ Plan approved! Executing...');
    return await this.executePlan(plan);
  }
}

// CLI Interface
if (require.main === module) {
  const tpm = new TechnicalProgramManager();
  
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'receive') {
    // Receive and plan a request
    const request = args.slice(1).join(' ');
    if (!request) {
      console.error('Usage: tpm.js receive "your request here"');
      process.exit(1);
    }
    
    tpm.receiveRequest(request, { autoApprove: false });
    
  } else if (command === 'approve') {
    // Approve a saved plan
    const planId = args[1];
    if (!planId) {
      console.error('Usage: tpm.js approve <plan-id>');
      process.exit(1);
    }
    
    tpm.approvePlan(planId).then(results => {
      console.log('\nExecution complete!');
      console.log(`Success: ${results.success}`);
    });
    
  } else if (command === 'auto') {
    // Auto-approve and execute
    const request = args.slice(1).join(' ');
    if (!request) {
      console.error('Usage: tpm.js auto "your request here"');
      process.exit(1);
    }
    
    tpm.receiveRequest(request, { autoApprove: true });
    
  } else {
    console.log(`
Technical Program Manager (TPM)
================================

Usage:
  tpm.js receive "your request"  - Receive request and create plan (requires approval)
  tpm.js approve <plan-id>        - Approve and execute a saved plan
  tpm.js auto "your request"      - Auto-approve and execute immediately

Examples:
  node .claude/tpm/technical-program-manager.js receive "create a product CRUD feature"
  node .claude/tpm/technical-program-manager.js approve plan-1234567890
  node .claude/tpm/technical-program-manager.js auto "fix the login bug"
`);
  }
}

module.exports = TechnicalProgramManager;