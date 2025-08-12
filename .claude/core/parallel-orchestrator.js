#!/usr/bin/env node

/**
 * Parallel Orchestrator - True parallel execution framework for sub-agents
 * Enables 3-5x performance improvement through actual parallel execution
 */

const EventEmitter = require('events');
const { performance } = require('perf_hooks');

class ParallelOrchestrator extends EventEmitter {
  constructor() {
    super();
    this.agents = new Map();
    this.context = new Map();
    this.dependencies = new Map();
    this.executionPlan = [];
    this.metrics = {
      startTime: 0,
      endTime: 0,
      agentExecutions: [],
      parallelizationRate: 0
    };
  }

  /**
   * Register a specialized agent
   */
  registerAgent(name, config) {
    this.agents.set(name, {
      name,
      type: config.type || 'specialized',
      capabilities: config.capabilities || [],
      executor: config.executor,
      dependencies: config.dependencies || [],
      status: 'idle',
      result: null,
      error: null
    });
  }

  /**
   * Analyze task and create execution plan
   */
  analyzeTask(taskDescription) {
    const plan = {
      phases: [],
      agents: [],
      estimatedTime: 0,
      dependencies: new Map()
    };

    // Domain detection
    const domains = this.detectDomains(taskDescription);
    
    // Agent selection based on domains
    const selectedAgents = this.selectAgents(domains);
    
    // Build dependency graph
    const dependencyGraph = this.buildDependencyGraph(selectedAgents);
    
    // Create execution phases
    plan.phases = this.createExecutionPhases(dependencyGraph);
    plan.agents = selectedAgents;
    plan.estimatedTime = this.estimateExecutionTime(plan.phases);
    
    return plan;
  }

  /**
   * Execute task with true parallel execution
   */
  async execute(taskDescription, options = {}) {
    this.metrics.startTime = performance.now();
    
    // Analyze and plan
    const plan = this.analyzeTask(taskDescription);
    this.executionPlan = plan.phases;
    
    // Emit planning complete
    this.emit('planning_complete', plan);
    
    // Execute phases
    const results = new Map();
    
    for (const phase of plan.phases) {
      this.emit('phase_start', phase);
      
      // Execute all agents in phase in parallel
      const phasePromises = phase.agents.map(agentName => 
        this.executeAgent(agentName, taskDescription, results)
      );
      
      // Wait for all agents in phase to complete
      const phaseResults = await Promise.allSettled(phasePromises);
      
      // Process results
      phaseResults.forEach((result, index) => {
        const agentName = phase.agents[index];
        if (result.status === 'fulfilled') {
          results.set(agentName, result.value);
          this.emit('agent_complete', { agent: agentName, result: result.value });
        } else {
          this.emit('agent_error', { agent: agentName, error: result.reason });
          if (!options.continueOnError) {
            throw new Error(`Agent ${agentName} failed: ${result.reason}`);
          }
        }
      });
      
      this.emit('phase_complete', phase);
    }
    
    this.metrics.endTime = performance.now();
    this.calculateMetrics();
    
    return {
      success: true,
      results: Object.fromEntries(results),
      metrics: this.metrics,
      executionTime: this.metrics.endTime - this.metrics.startTime
    };
  }

  /**
   * Execute individual agent
   */
  async executeAgent(agentName, task, previousResults) {
    const agent = this.agents.get(agentName);
    if (!agent) {
      throw new Error(`Agent ${agentName} not found`);
    }
    
    const startTime = performance.now();
    agent.status = 'running';
    this.emit('agent_start', agentName);
    
    try {
      // Prepare agent context with previous results
      const context = {
        task,
        previousResults: Object.fromEntries(previousResults),
        sharedContext: Object.fromEntries(this.context)
      };
      
      // Execute agent
      const result = await agent.executor(context);
      
      // Update metrics
      const executionTime = performance.now() - startTime;
      this.metrics.agentExecutions.push({
        agent: agentName,
        executionTime,
        status: 'success'
      });
      
      agent.status = 'completed';
      agent.result = result;
      
      return result;
    } catch (error) {
      agent.status = 'failed';
      agent.error = error;
      
      this.metrics.agentExecutions.push({
        agent: agentName,
        executionTime: performance.now() - startTime,
        status: 'failed',
        error: error.message
      });
      
      throw error;
    }
  }

  /**
   * Detect domains from task description
   */
  detectDomains(taskDescription) {
    const domains = new Set();
    const keywords = {
      frontend: /component|page|dashboard|form|button|modal|UI|React|JSX/i,
      backend: /API|endpoint|route|controller|middleware|REST|CRUD/i,
      database: /table|migration|model|schema|database|PostgreSQL/i,
      validation: /form|input|validation|rules|Zod|FormRequest/i,
      testing: /test|QA|screenshot|verify|check|visual/i
    };
    
    for (const [domain, pattern] of Object.entries(keywords)) {
      if (pattern.test(taskDescription)) {
        domains.add(domain);
      }
    }
    
    return Array.from(domains);
  }

  /**
   * Select agents based on domains
   */
  selectAgents(domains) {
    const agentMap = {
      frontend: ['react-ui', 'forms-validation'],
      backend: ['http-api', 'domain-services'],
      database: ['schema-seeds'],
      validation: ['forms-validation'],
      testing: ['visual-qa']
    };
    
    const selectedAgents = new Set();
    
    for (const domain of domains) {
      const agents = agentMap[domain] || [];
      agents.forEach(agent => selectedAgents.add(agent));
    }
    
    // Add integration agents if needed
    if (domains.includes('frontend') && domains.includes('backend')) {
      selectedAgents.add('inertia-orchestrator');
    }
    
    return Array.from(selectedAgents);
  }

  /**
   * Build dependency graph
   */
  buildDependencyGraph(agents) {
    const graph = new Map();
    
    const dependencies = {
      'react-ui': ['schema-seeds'],
      'forms-validation': ['schema-seeds'],
      'http-api': ['schema-seeds'],
      'domain-services': ['schema-seeds', 'http-api'],
      'inertia-orchestrator': ['http-api', 'react-ui'],
      'visual-qa': ['react-ui', 'inertia-orchestrator']
    };
    
    for (const agent of agents) {
      const deps = dependencies[agent] || [];
      graph.set(agent, deps.filter(dep => agents.includes(dep)));
    }
    
    return graph;
  }

  /**
   * Create execution phases based on dependencies
   */
  createExecutionPhases(dependencyGraph) {
    const phases = [];
    const executed = new Set();
    const remaining = new Set(dependencyGraph.keys());
    
    while (remaining.size > 0) {
      const phase = {
        number: phases.length + 1,
        agents: []
      };
      
      // Find agents that can execute in this phase
      for (const agent of remaining) {
        const deps = dependencyGraph.get(agent) || [];
        if (deps.every(dep => executed.has(dep))) {
          phase.agents.push(agent);
        }
      }
      
      if (phase.agents.length === 0) {
        throw new Error('Circular dependency detected in agent graph');
      }
      
      // Mark agents as executed
      phase.agents.forEach(agent => {
        executed.add(agent);
        remaining.delete(agent);
      });
      
      phases.push(phase);
    }
    
    return phases;
  }

  /**
   * Estimate execution time
   */
  estimateExecutionTime(phases) {
    const avgAgentTime = 30000; // 30 seconds average per agent
    let totalTime = 0;
    
    for (const phase of phases) {
      // Parallel execution - time is the slowest agent in phase
      totalTime += avgAgentTime;
    }
    
    return totalTime;
  }

  /**
   * Calculate execution metrics
   */
  calculateMetrics() {
    const totalAgents = this.metrics.agentExecutions.length;
    const totalTime = this.metrics.endTime - this.metrics.startTime;
    
    // Calculate parallelization rate
    const sequentialTime = this.metrics.agentExecutions.reduce(
      (sum, exec) => sum + exec.executionTime, 0
    );
    
    this.metrics.parallelizationRate = (sequentialTime / totalTime - 1) * 100;
    this.metrics.speedup = sequentialTime / totalTime;
  }

  /**
   * Get execution status
   */
  getStatus() {
    const status = {
      agents: [],
      currentPhase: null,
      progress: 0
    };
    
    for (const [name, agent] of this.agents) {
      status.agents.push({
        name,
        status: agent.status,
        hasResult: !!agent.result,
        hasError: !!agent.error
      });
    }
    
    // Calculate overall progress
    const completed = status.agents.filter(a => a.status === 'completed').length;
    const total = status.agents.length;
    status.progress = total > 0 ? (completed / total) * 100 : 0;
    
    return status;
  }

  /**
   * Monitor execution with visual dashboard
   */
  startMonitoring(updateInterval = 1000) {
    const monitor = setInterval(() => {
      const status = this.getStatus();
      this.renderDashboard(status);
      
      if (status.progress === 100) {
        clearInterval(monitor);
      }
    }, updateInterval);
    
    return monitor;
  }

  /**
   * Render visual dashboard
   */
  renderDashboard(status) {
    console.clear();
    console.log('╭──────────────────────────────────────────────────────────╮');
    console.log('│              🚀 PARALLEL AGENTS EXECUTION                │');
    console.log('├──────────────────────────────────────────────────────────┤');
    console.log(`│ Progress: ${this.renderProgressBar(status.progress)} ${status.progress.toFixed(0)}%`);
    console.log('├──────────────────────────────────────────────────────────┤');
    
    for (const agent of status.agents) {
      const emoji = this.getStatusEmoji(agent.status);
      const name = agent.name.padEnd(20);
      console.log(`│ ${emoji} ${name} ${agent.status.padEnd(15)}`);
    }
    
    console.log('├──────────────────────────────────────────────────────────┤');
    
    if (this.metrics.parallelizationRate > 0) {
      console.log(`│ Speedup: ${this.metrics.speedup.toFixed(1)}x | Parallel Rate: ${this.metrics.parallelizationRate.toFixed(0)}%`);
    }
    
    console.log('╰──────────────────────────────────────────────────────────╯');
  }

  /**
   * Render progress bar
   */
  renderProgressBar(progress) {
    const width = 30;
    const filled = Math.floor((progress / 100) * width);
    const empty = width - filled;
    return '[' + '█'.repeat(filled) + '░'.repeat(empty) + ']';
  }

  /**
   * Get status emoji
   */
  getStatusEmoji(status) {
    const emojis = {
      idle: '⏸️',
      running: '🟢',
      completed: '✅',
      failed: '❌',
      blocked: '🔵'
    };
    return emojis[status] || '❓';
  }
}

module.exports = ParallelOrchestrator;