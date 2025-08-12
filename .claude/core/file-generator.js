#!/usr/bin/env node

/**
 * File Generator - Handles file system operations for code generation
 * Creates, updates, and manages project files
 */

const fs = require('fs').promises;
const path = require('path');

class FileGenerator {
  constructor(projectRoot = '/Users/ck/Documents/Dev/ck-ecommerce') {
    this.projectRoot = projectRoot;
  }

  /**
   * Write content to a file, creating directories if needed
   */
  async writeFile(relativePath, content) {
    const fullPath = path.join(this.projectRoot, relativePath);
    const dir = path.dirname(fullPath);
    
    // Create directory if it doesn't exist
    await this.ensureDirectory(dir);
    
    // Write the file
    await fs.writeFile(fullPath, content, 'utf8');
    
    return fullPath;
  }

  /**
   * Read file content
   */
  async readFile(relativePath) {
    const fullPath = path.join(this.projectRoot, relativePath);
    
    try {
      const content = await fs.readFile(fullPath, 'utf8');
      return content;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  /**
   * Check if file exists
   */
  async fileExists(relativePath) {
    const fullPath = path.join(this.projectRoot, relativePath);
    
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure directory exists, create if not
   */
  async ensureDirectory(dirPath) {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }

  /**
   * Append content to a file
   */
  async appendToFile(relativePath, content) {
    const fullPath = path.join(this.projectRoot, relativePath);
    
    // Check if file exists
    const exists = await this.fileExists(relativePath);
    
    if (!exists) {
      // Create the file if it doesn't exist
      return await this.writeFile(relativePath, content);
    }
    
    // Append to existing file
    await fs.appendFile(fullPath, content, 'utf8');
    
    return fullPath;
  }

  /**
   * Insert content at a specific position in a file
   */
  async insertInFile(relativePath, searchPattern, content, position = 'after') {
    const existingContent = await this.readFile(relativePath);
    
    if (!existingContent) {
      throw new Error(`File not found: ${relativePath}`);
    }
    
    let newContent;
    
    if (position === 'after') {
      newContent = existingContent.replace(searchPattern, `$&\n${content}`);
    } else if (position === 'before') {
      newContent = existingContent.replace(searchPattern, `${content}\n$&`);
    } else if (position === 'replace') {
      newContent = existingContent.replace(searchPattern, content);
    }
    
    await this.writeFile(relativePath, newContent);
    
    return true;
  }

  /**
   * Update or create a Laravel route file
   */
  async updateRouteFile(routeFile, routeContent) {
    const routePath = `routes/${routeFile}`;
    const existingContent = await this.readFile(routePath);
    
    if (!existingContent) {
      // Create new route file
      const newContent = `<?php

use Illuminate\\Support\\Facades\\Route;
use App\\Http\\Controllers\\${routeContent.controller || 'Controller'};

${routeContent.content}`;
      
      return await this.writeFile(routePath, newContent);
    }
    
    // Append to existing route file
    const insertPoint = existingContent.lastIndexOf('});') || existingContent.length;
    const beforeInsert = existingContent.substring(0, insertPoint);
    const afterInsert = existingContent.substring(insertPoint);
    
    const newContent = beforeInsert + '\n' + routeContent.content + '\n' + afterInsert;
    
    return await this.writeFile(routePath, newContent);
  }

  /**
   * Generate migration timestamp
   */
  generateMigrationTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    return `${year}_${month}_${day}_${hours}${minutes}${seconds}`;
  }

  /**
   * Create a Laravel migration file
   */
  async createMigration(name, content) {
    const timestamp = this.generateMigrationTimestamp();
    const filename = `${timestamp}_${name}.php`;
    const filepath = `database/migrations/${filename}`;
    
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: filename
    };
  }

  /**
   * Create a Laravel model file
   */
  async createModel(name, content) {
    const filepath = `app/Models/${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * Create a Laravel controller file
   */
  async createController(name, content, subdirectory = '') {
    const dir = subdirectory ? `${subdirectory}/` : '';
    const filepath = `app/Http/Controllers/${dir}${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * Create a Laravel request file
   */
  async createRequest(name, content, subdirectory = '') {
    const dir = subdirectory ? `${subdirectory}/` : '';
    const filepath = `app/Http/Requests/${dir}${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * Create a Laravel resource file
   */
  async createResource(name, content, subdirectory = '') {
    const dir = subdirectory ? `${subdirectory}/` : '';
    const filepath = `app/Http/Resources/${dir}${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * Create a React component file
   */
  async createReactComponent(name, content, subdirectory = '') {
    const dir = subdirectory ? `${subdirectory}/` : '';
    const filepath = `resources/js/Components/${dir}${name}.tsx`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.tsx`
    };
  }

  /**
   * Create a React page file
   */
  async createReactPage(name, content, subdirectory = '') {
    const dir = subdirectory ? `${subdirectory}/` : '';
    const filepath = `resources/js/Pages/${dir}${name}.tsx`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.tsx`
    };
  }

  /**
   * Create a Zod schema file
   */
  async createZodSchema(name, content) {
    const filepath = `resources/js/schemas/${name}.ts`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.ts`
    };
  }

  /**
   * Create a seeder file
   */
  async createSeeder(name, content) {
    const filepath = `database/seeders/${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * Create a factory file
   */
  async createFactory(name, content) {
    const filepath = `database/factories/${name}.php`;
    await this.writeFile(filepath, content);
    
    return {
      path: filepath,
      filename: `${name}.php`
    };
  }

  /**
   * List files in a directory
   */
  async listFiles(relativePath, pattern = null) {
    const fullPath = path.join(this.projectRoot, relativePath);
    
    try {
      const files = await fs.readdir(fullPath);
      
      if (pattern) {
        const regex = new RegExp(pattern);
        return files.filter(file => regex.test(file));
      }
      
      return files;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Delete a file
   */
  async deleteFile(relativePath) {
    const fullPath = path.join(this.projectRoot, relativePath);
    
    try {
      await fs.unlink(fullPath);
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return false;
      }
      throw error;
    }
  }

  /**
   * Copy a file
   */
  async copyFile(sourcePath, destPath) {
    const sourceFullPath = path.join(this.projectRoot, sourcePath);
    const destFullPath = path.join(this.projectRoot, destPath);
    
    // Ensure destination directory exists
    await this.ensureDirectory(path.dirname(destFullPath));
    
    await fs.copyFile(sourceFullPath, destFullPath);
    
    return destFullPath;
  }
}

module.exports = FileGenerator;