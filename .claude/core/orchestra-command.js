#!/usr/bin/env node

/**
 * Orchestra Command - Main entry point for parallel agent execution
 * Integrates all components for true parallel CRUD in < 5 minutes
 */

const ParallelOrchestrator = require('./parallel-orchestrator');
const AgentRegistry = require('./agent-registry-v2'); // Use real implementation
const { getSharedContext } = require('./shared-context');
const { performance } = require('perf_hooks');
const chalk = require('chalk');

class OrchestraCommand {
  constructor() {
    this.orchestrator = new ParallelOrchestrator();
    this.registry = new AgentRegistry();
    this.context = getSharedContext();
    this.setupAgents();
  }

  /**
   * Setup agents with real executors
   */
  setupAgents() {
    // Get all agents from registry
    const agents = this.registry.getAllAgents();
    
    // Register each agent with orchestrator
    for (const agent of agents) {
      this.orchestrator.registerAgent(agent.name, {
        type: agent.type,
        capabilities: agent.capabilities,
        executor: this.wrapExecutor(agent),
        dependencies: agent.dependencies
      });
    }
  }

  /**
   * Wrap agent executor with context and error handling
   */
  wrapExecutor(agent) {
    return async (context) => {
      const startTime = performance.now();
      
      try {
        // Add shared context access
        context.sharedContext = this.context;
        context.agentName = agent.name;
        
        // Execute agent
        const result = await agent.executor(context);
        
        // Store results in shared context
        await this.context.setDomainContext(
          agent.type,
          { [agent.name]: result },
          agent.name
        );
        
        // Update metrics
        const executionTime = performance.now() - startTime;
        this.updateAgentMetrics(agent.name, executionTime, true);
        
        return result;
      } catch (error) {
        // Update metrics for failure
        const executionTime = performance.now() - startTime;
        this.updateAgentMetrics(agent.name, executionTime, false);
        
        throw error;
      }
    };
  }

  /**
   * Execute orchestra command
   */
  async execute(taskDescription, options = {}) {
    console.log(chalk.cyan('\n🎭 Orchestra Command - Parallel Agent Execution\n'));
    console.log(chalk.gray(`Task: ${taskDescription}\n`));
    
    const startTime = performance.now();
    
    try {
      // Start monitoring if requested
      let monitor;
      if (options.monitor !== false) {
        monitor = this.orchestrator.startMonitoring(500);
      }
      
      // Set up event listeners for progress
      this.setupEventListeners();
      
      // Execute with parallel orchestrator
      const result = await this.orchestrator.execute(taskDescription, {
        continueOnError: options.continueOnError || false
      });
      
      // Stop monitoring
      if (monitor) {
        clearInterval(monitor);
      }
      
      // Calculate total time
      const totalTime = performance.now() - startTime;
      
      // Display results
      this.displayResults(result, totalTime);
      
      // Check if we met the 5-minute target
      if (totalTime < 300000) { // 5 minutes in ms
        console.log(chalk.green(`\n✨ SUCCESS: Completed in ${(totalTime / 1000).toFixed(1)}s (under 5-minute target!)\n`));
      } else {
        console.log(chalk.yellow(`\n⚠️  WARNING: Took ${(totalTime / 1000).toFixed(1)}s (exceeded 5-minute target)\n`));
      }
      
      return result;
      
    } catch (error) {
      console.error(chalk.red(`\n❌ Orchestra execution failed: ${error.message}\n`));
      throw error;
    }
  }

  /**
   * Setup event listeners for progress tracking
   */
  setupEventListeners() {
    this.orchestrator.on('planning_complete', (plan) => {
      console.log(chalk.blue('\n📋 Execution Plan:'));
      console.log(chalk.gray('─'.repeat(50)));
      
      for (const phase of plan.phases) {
        console.log(chalk.yellow(`Phase ${phase.number}:`));
        const agents = phase.agents.map(a => `  • ${a}`).join('\n');
        console.log(chalk.gray(agents));
      }
      
      console.log(chalk.gray('─'.repeat(50)));
      console.log(chalk.cyan(`Estimated time: ${(plan.estimatedTime / 1000).toFixed(0)}s\n`));
    });

    this.orchestrator.on('phase_start', (phase) => {
      const agentList = phase.agents.join(', ');
      console.log(chalk.blue(`\n▶️  Phase ${phase.number} starting: ${agentList}`));
    });

    this.orchestrator.on('agent_complete', ({ agent, result }) => {
      const resultKeys = result ? Object.keys(result).length : 0;
      console.log(chalk.green(`  ✓ ${agent} completed (${resultKeys} artifacts)`));
    });

    this.orchestrator.on('agent_error', ({ agent, error }) => {
      console.log(chalk.red(`  ✗ ${agent} failed: ${error.message}`));
    });

    this.orchestrator.on('phase_complete', (phase) => {
      console.log(chalk.blue(`✅ Phase ${phase.number} complete`));
    });
  }

  /**
   * Display execution results
   */
  displayResults(result, totalTime) {
    console.log(chalk.cyan('\n📊 Execution Results:'));
    console.log(chalk.gray('═'.repeat(60)));
    
    // Display agent results
    for (const [agent, agentResult] of Object.entries(result.results)) {
      console.log(chalk.yellow(`\n${agent}:`));
      
      if (typeof agentResult === 'object' && agentResult !== null) {
        for (const [key, value] of Object.entries(agentResult)) {
          if (Array.isArray(value)) {
            console.log(`  ${key}: ${value.length} items`);
          } else if (typeof value === 'object') {
            console.log(`  ${key}: ${JSON.stringify(value).substring(0, 50)}...`);
          } else {
            console.log(`  ${key}: ${value}`);
          }
        }
      }
    }
    
    // Display metrics
    console.log(chalk.cyan('\n⚡ Performance Metrics:'));
    console.log(chalk.gray('─'.repeat(60)));
    console.log(`Total Time: ${(totalTime / 1000).toFixed(2)}s`);
    console.log(`Parallelization Rate: ${result.metrics.parallelizationRate.toFixed(0)}%`);
    console.log(`Speedup: ${result.metrics.speedup.toFixed(1)}x`);
    
    // Display shared context summary
    const contextSummary = this.context.getSummary();
    console.log(chalk.cyan('\n🔗 Shared Context:'));
    console.log(chalk.gray('─'.repeat(60)));
    console.log(`Total Keys: ${contextSummary.totalKeys}`);
    console.log(`Domains: ${contextSummary.domains.join(', ')}`);
    console.log(`Active Agents: ${contextSummary.agents.join(', ')}`);
  }

  /**
   * Update agent metrics
   */
  updateAgentMetrics(agentName, executionTime, success) {
    const agent = this.registry.getAgent(agentName);
    if (agent) {
      agent.metrics.totalRuns++;
      
      // Update average execution time
      const prevAvg = agent.metrics.avgExecutionTime;
      const prevTotal = prevAvg * (agent.metrics.totalRuns - 1);
      agent.metrics.avgExecutionTime = (prevTotal + executionTime) / agent.metrics.totalRuns;
      
      // Update success rate
      if (!success) {
        const prevSuccesses = (agent.metrics.successRate / 100) * (agent.metrics.totalRuns - 1);
        agent.metrics.successRate = (prevSuccesses / agent.metrics.totalRuns) * 100;
      }
      
      agent.lastRun = Date.now();
    }
  }

  /**
   * Run benchmark for CRUD operations
   */
  async benchmark() {
    console.log(chalk.cyan('\n🏁 Running CRUD Benchmark...\n'));
    
    const crudTasks = [
      'Create a complete user management system with CRUD operations, including database tables, models, API endpoints, services, repositories, React components, forms with validation, and visual tests',
      'Build a product catalog with categories, including all CRUD operations, search, filtering, pagination, and admin interface',
      'Implement an order management system with full CRUD, status tracking, notifications, and dashboard views'
    ];
    
    const results = [];
    
    for (const task of crudTasks) {
      console.log(chalk.yellow(`\nBenchmarking: ${task.substring(0, 50)}...\n`));
      
      const startTime = performance.now();
      
      try {
        await this.execute(task, { monitor: false });
        const executionTime = performance.now() - startTime;
        
        results.push({
          task: task.substring(0, 50),
          time: executionTime,
          success: true,
          under5min: executionTime < 300000
        });
      } catch (error) {
        results.push({
          task: task.substring(0, 50),
          time: performance.now() - startTime,
          success: false,
          error: error.message
        });
      }
    }
    
    // Display benchmark results
    console.log(chalk.cyan('\n📈 Benchmark Results:'));
    console.log(chalk.gray('═'.repeat(70)));
    console.log(chalk.gray('Task'.padEnd(35) + 'Time'.padEnd(15) + 'Status'.padEnd(10) + '< 5min'));
    console.log(chalk.gray('─'.repeat(70)));
    
    for (const result of results) {
      const time = `${(result.time / 1000).toFixed(1)}s`.padEnd(15);
      const status = result.success ? chalk.green('✓'.padEnd(10)) : chalk.red('✗'.padEnd(10));
      const under5 = result.under5min ? chalk.green('✓') : chalk.red('✗');
      
      console.log(`${result.task.substring(0, 35).padEnd(35)}${time}${status}${under5}`);
    }
    
    // Calculate average
    const successfulRuns = results.filter(r => r.success);
    const avgTime = successfulRuns.reduce((sum, r) => sum + r.time, 0) / successfulRuns.length;
    const under5minCount = results.filter(r => r.under5min).length;
    
    console.log(chalk.gray('─'.repeat(70)));
    console.log(chalk.cyan(`\nAverage Time: ${(avgTime / 1000).toFixed(1)}s`));
    console.log(chalk.cyan(`Success Rate: ${(successfulRuns.length / results.length * 100).toFixed(0)}%`));
    console.log(chalk.cyan(`Under 5 min: ${under5minCount}/${results.length}`));
    
    if (avgTime < 300000) {
      console.log(chalk.green('\n🎉 BENCHMARK PASSED: Average CRUD time under 5 minutes!'));
    } else {
      console.log(chalk.yellow('\n⚠️  BENCHMARK FAILED: Average CRUD time exceeds 5 minutes'));
    }
  }
}

// CLI interface
if (require.main === module) {
  const command = new OrchestraCommand();
  const args = process.argv.slice(2);
  
  if (args[0] === 'benchmark') {
    command.benchmark().catch(console.error);
  } else if (args[0]) {
    const task = args.join(' ');
    command.execute(task).catch(console.error);
  } else {
    console.log(chalk.yellow('Usage:'));
    console.log('  node orchestra-command.js <task description>');
    console.log('  node orchestra-command.js benchmark');
    console.log('\nExamples:');
    console.log('  node orchestra-command.js "Create user management CRUD"');
    console.log('  node orchestra-command.js benchmark');
  }
}

module.exports = OrchestraCommand;