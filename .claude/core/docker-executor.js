#!/usr/bin/env node

/**
 * Docker Executor - Executes commands in Docker containers
 * Provides methods for running artisan, npm, and other commands
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const path = require('path');

class DockerExecutor {
  constructor(projectPath = '/Users/ck/Documents/Dev/ck-ecommerce') {
    this.projectPath = projectPath;
    this.appContainer = 'app';
    this.nodeContainer = 'app'; // Using same container for npm
  }

  /**
   * Execute artisan command in Docker
   */
  async artisan(command, options = {}) {
    try {
      const fullCommand = `docker compose exec ${this.appContainer} php artisan ${command}`;
      const result = await this.execute(fullCommand, options);
      return result;
    } catch (error) {
      console.error(`Artisan command failed: ${command}`, error.message);
      throw error;
    }
  }

  /**
   * Execute npm command in Docker
   */
  async npm(command, options = {}) {
    try {
      const fullCommand = `docker compose exec ${this.nodeContainer} npm ${command}`;
      const result = await this.execute(fullCommand, options);
      return result;
    } catch (error) {
      console.error(`NPM command failed: ${command}`, error.message);
      throw error;
    }
  }

  /**
   * Execute composer command in Docker
   */
  async composer(command, options = {}) {
    try {
      const fullCommand = `docker compose exec ${this.appContainer} composer ${command}`;
      const result = await this.execute(fullCommand, options);
      return result;
    } catch (error) {
      console.error(`Composer command failed: ${command}`, error.message);
      throw error;
    }
  }

  /**
   * Execute generic command in Docker
   */
  async exec(container, command, options = {}) {
    try {
      const fullCommand = `docker compose exec ${container} ${command}`;
      const result = await this.execute(fullCommand, options);
      return result;
    } catch (error) {
      console.error(`Docker exec failed: ${command}`, error.message);
      throw error;
    }
  }

  /**
   * Execute command with proper working directory
   */
  async execute(command, options = {}) {
    const execOptions = {
      cwd: this.projectPath,
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      ...options
    };

    try {
      const { stdout, stderr } = await execAsync(command, execOptions);
      
      if (stderr && !options.ignoreStderr) {
        console.warn('Command stderr:', stderr);
      }
      
      return {
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        success: true
      };
    } catch (error) {
      return {
        stdout: error.stdout?.trim() || '',
        stderr: error.stderr?.trim() || error.message,
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Create Laravel migration
   */
  async makeMigration(name, options = {}) {
    let command = `make:migration ${name}`;
    
    if (options.create) {
      command += ` --create=${options.create}`;
    } else if (options.table) {
      command += ` --table=${options.table}`;
    }
    
    return await this.artisan(command);
  }

  /**
   * Create Laravel model
   */
  async makeModel(name, options = {}) {
    let command = `make:model ${name}`;
    
    if (options.migration) command += ' -m';
    if (options.controller) command += ' -c';
    if (options.resource) command += ' -r';
    if (options.factory) command += ' -f';
    if (options.seeder) command += ' -s';
    if (options.all) command += ' -a';
    
    return await this.artisan(command);
  }

  /**
   * Create Laravel controller
   */
  async makeController(name, options = {}) {
    let command = `make:controller ${name}`;
    
    if (options.resource) command += ' --resource';
    if (options.api) command += ' --api';
    if (options.model) command += ` --model=${options.model}`;
    
    return await this.artisan(command);
  }

  /**
   * Create Laravel request
   */
  async makeRequest(name) {
    return await this.artisan(`make:request ${name}`);
  }

  /**
   * Create Laravel resource
   */
  async makeResource(name, options = {}) {
    let command = `make:resource ${name}`;
    
    if (options.collection) command += ' --collection';
    
    return await this.artisan(command);
  }

  /**
   * Create Laravel seeder
   */
  async makeSeeder(name) {
    return await this.artisan(`make:seeder ${name}`);
  }

  /**
   * Create Laravel factory
   */
  async makeFactory(name, options = {}) {
    let command = `make:factory ${name}`;
    
    if (options.model) command += ` --model=${options.model}`;
    
    return await this.artisan(command);
  }

  /**
   * Create Laravel middleware
   */
  async makeMiddleware(name) {
    return await this.artisan(`make:middleware ${name}`);
  }

  /**
   * Create Laravel policy
   */
  async makePolicy(name, options = {}) {
    let command = `make:policy ${name}`;
    
    if (options.model) command += ` --model=${options.model}`;
    
    return await this.artisan(command);
  }

  /**
   * Run migrations
   */
  async migrate(options = {}) {
    let command = 'migrate';
    
    if (options.fresh) command += ' --fresh';
    if (options.seed) command += ' --seed';
    if (options.force) command += ' --force';
    
    return await this.artisan(command);
  }

  /**
   * Run seeders
   */
  async seed(options = {}) {
    let command = 'db:seed';
    
    if (options.class) command += ` --class=${options.class}`;
    
    return await this.artisan(command);
  }

  /**
   * Clear various caches
   */
  async clearCache() {
    const commands = [
      'cache:clear',
      'config:clear',
      'route:clear',
      'view:clear'
    ];
    
    const results = [];
    for (const cmd of commands) {
      results.push(await this.artisan(cmd));
    }
    
    return results;
  }

  /**
   * Run tests
   */
  async test(options = {}) {
    let command = 'test';
    
    if (options.filter) command += ` --filter=${options.filter}`;
    if (options.coverage) command += ' --coverage';
    if (options.parallel) command += ' --parallel';
    
    return await this.artisan(command);
  }

  /**
   * Build frontend assets
   */
  async buildAssets(options = {}) {
    const command = options.dev ? 'run dev' : 'run build';
    return await this.npm(command);
  }

  /**
   * Install npm packages
   */
  async npmInstall(packages = [], options = {}) {
    let command = 'install';
    
    if (packages.length > 0) {
      command += ' ' + packages.join(' ');
    }
    
    if (options.save) command += ' --save';
    if (options.saveDev) command += ' --save-dev';
    
    return await this.npm(command);
  }

  /**
   * Check if Docker is running
   */
  async checkDocker() {
    try {
      const result = await this.execute('docker compose ps');
      return result.success;
    } catch (error) {
      return false;
    }
  }

  /**
   * Start Docker containers
   */
  async startDocker() {
    return await this.execute('docker compose up -d');
  }

  /**
   * Stop Docker containers
   */
  async stopDocker() {
    return await this.execute('docker compose down');
  }
}

module.exports = DockerExecutor;