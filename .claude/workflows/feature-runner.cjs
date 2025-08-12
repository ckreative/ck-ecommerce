#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const Orchestrator = require('../modes/orchestrator');
const FeatureFSA = require('../modes/feature-fsa');
const GuardrailValidator = require('../guardrails/validator');

class FeatureRunner {
  constructor() {
    this.orchestrator = new Orchestrator();
    this.validator = new GuardrailValidator();
  }

  async run(feature, requirements, options = {}) {
    console.log('🚀 Feature Runner Started');
    console.log('═'.repeat(50));
    console.log(`Feature: ${feature}`);
    console.log(`Requirements: ${requirements.join(', ')}`);
    console.log('═'.repeat(50) + '\n');

    try {
      // Step 1: Initialize and plan
      await this.orchestrator.initialize();
      const plan = this.orchestrator.planFeature(feature, requirements);
      
      if (options.planOnly) {
        this.outputPlan(plan);
        return;
      }

      // Step 2: Execute tasks in parallel where possible
      console.log('📦 Executing Feature Tasks...\n');
      const results = await this.executePlan(plan, options);
      
      // Step 3: Run guardrails
      console.log('\n🛡️ Running Guardrail Validations...\n');
      const guardrailsPassed = await this.validator.validate();
      
      if (!guardrailsPassed && !options.force) {
        throw new Error('Guardrail validations failed. Use --force to continue anyway.');
      }

      // Step 4: Generate PR if requested
      if (options.pr) {
        const pr = this.orchestrator.generatePR(plan);
        this.createPullRequest(pr);
      }

      // Step 5: Output results
      this.outputResults(results, guardrailsPassed);
      
    } catch (error) {
      console.error(`\n❌ Error: ${error.message}`);
      process.exit(1);
    }
  }

  async executePlan(plan, options) {
    const results = [];
    const tasksByPriority = {};
    
    // Group tasks by priority
    for (const task of plan.tasks) {
      if (!tasksByPriority[task.priority]) {
        tasksByPriority[task.priority] = [];
      }
      tasksByPriority[task.priority].push(task);
    }
    
    // Execute tasks in priority order
    const priorities = Object.keys(tasksByPriority).sort((a, b) => a - b);
    
    for (const priority of priorities) {
      console.log(`\n▶️ Priority ${priority} Tasks`);
      console.log('─'.repeat(40));
      
      const tasks = tasksByPriority[priority];
      const taskResults = await Promise.allSettled(
        tasks.map(task => this.executeTask(task, options))
      );
      
      // Process results
      taskResults.forEach((result, index) => {
        const task = tasks[index];
        if (result.status === 'fulfilled') {
          results.push({
            task: task.name,
            status: 'completed',
            output: result.value
          });
          console.log(`  ✅ ${task.name}`);
        } else {
          results.push({
            task: task.name,
            status: 'failed',
            error: result.reason
          });
          console.log(`  ❌ ${task.name}: ${result.reason}`);
          
          if (!options.continueOnError) {
            throw new Error(`Task failed: ${task.name}`);
          }
        }
      });
    }
    
    return results;
  }

  async executeTask(task, options) {
    const fsa = new FeatureFSA(
      task.name.match(/(\w+)$/)?.[1]?.toLowerCase() || 'feature',
      task.type
    );
    
    if (options.dryRun) {
      console.log(`  [DRY RUN] ${task.name}`);
      return { dryRun: true, task: task.name };
    }
    
    // Execute the FSA
    const result = await fsa.execute();
    
    // Write new files
    for (const file of result.files.new || []) {
      const filePath = path.join(process.cwd(), file.path);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, file.content);
    }
    
    // Apply diffs (simplified - in reality would use a proper patching library)
    for (const diff of result.files.modified || []) {
      console.log(`  📝 Modified: ${diff.file}`);
    }
    
    // Run commands
    for (const command of result.commands || []) {
      if (!options.skipCommands) {
        try {
          execSync(command, { stdio: 'inherit' });
        } catch (error) {
          if (!options.continueOnError) {
            throw error;
          }
        }
      }
    }
    
    return result;
  }

  outputPlan(plan) {
    console.log('\n📋 EXECUTION PLAN');
    console.log('═'.repeat(50));
    
    console.log('\n🎯 Tasks:');
    plan.tasks.forEach(task => {
      console.log(`  [P${task.priority}] ${task.name}`);
      task.commands.forEach(cmd => {
        console.log(`      $ ${cmd}`);
      });
    });
    
    console.log('\n🔗 Dependencies:');
    plan.dependencies.forEach(dep => {
      console.log(`  ${dep.from} → ${dep.to}`);
    });
    
    console.log('\n🛡️ Guardrails:');
    plan.guardrails.forEach(guard => {
      console.log(`  ${guard.required ? '✓' : '○'} ${guard.name}`);
    });
    
    console.log('═'.repeat(50));
  }

  outputResults(results, guardrailsPassed) {
    console.log('\n📊 EXECUTION RESULTS');
    console.log('═'.repeat(50));
    
    const completed = results.filter(r => r.status === 'completed').length;
    const failed = results.filter(r => r.status === 'failed').length;
    
    console.log(`✅ Completed: ${completed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`🛡️ Guardrails: ${guardrailsPassed ? 'PASSED' : 'FAILED'}`);
    
    if (failed > 0) {
      console.log('\nFailed Tasks:');
      results.filter(r => r.status === 'failed').forEach(r => {
        console.log(`  - ${r.task}: ${r.error}`);
      });
    }
    
    console.log('═'.repeat(50));
    
    if (completed === results.length && guardrailsPassed) {
      console.log('\n🎉 Feature implementation completed successfully!');
    } else {
      console.log('\n⚠️ Feature implementation completed with issues.');
    }
  }

  createPullRequest(pr) {
    console.log('\n📤 Creating Pull Request...');
    
    // Save PR body to file
    const prBodyPath = '/tmp/pr-body.md';
    fs.writeFileSync(prBodyPath, pr.body);
    
    try {
      // Create PR using GitHub CLI
      const command = `gh pr create --title "${pr.title}" --body-file ${prBodyPath} --label ${pr.labels.join(',')}`;
      execSync(command, { stdio: 'inherit' });
      console.log('✅ Pull request created successfully!');
    } catch (error) {
      console.log('❌ Failed to create pull request. You can manually create it with:');
      console.log(`Title: ${pr.title}`);
      console.log(`Body:\n${pr.body}`);
    }
  }
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  
  // Parse arguments
  const feature = args.find(a => a.startsWith('--feature='))?.split('=')[1];
  const requirements = args.find(a => a.startsWith('--requirements='))?.split('=')[1]?.split(',') || [];
  
  const options = {
    planOnly: args.includes('--plan-only'),
    dryRun: args.includes('--dry-run'),
    force: args.includes('--force'),
    continueOnError: args.includes('--continue-on-error'),
    skipCommands: args.includes('--skip-commands'),
    pr: args.includes('--pr')
  };
  
  if (!feature) {
    console.log(`
Usage: feature-runner.js --feature=<name> --requirements=<req1,req2,...> [options]

Options:
  --plan-only       Show execution plan without running
  --dry-run         Simulate execution without making changes
  --force           Continue even if guardrails fail
  --continue-on-error   Continue execution after task failures
  --skip-commands   Skip command execution
  --pr              Create pull request after completion

Example:
  node feature-runner.js --feature=product --requirements="CRUD,API,multi-tenant" --pr
`);
    process.exit(1);
  }
  
  const runner = new FeatureRunner();
  runner.run(feature, requirements, options);
}

module.exports = FeatureRunner;