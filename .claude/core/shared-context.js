#!/usr/bin/env node

/**
 * Shared Context Manager - Enables agents to share state and results
 * Provides thread-safe access to shared data with event-driven updates
 */

const EventEmitter = require('events');
const { performance } = require('perf_hooks');

class SharedContextManager extends EventEmitter {
  constructor() {
    super();
    this.context = new Map();
    this.locks = new Map();
    this.history = [];
    this.subscriptions = new Map();
  }

  /**
   * Set a value in the shared context
   */
  async set(key, value, agentName = 'unknown') {
    // Acquire lock
    await this.acquireLock(key, agentName);
    
    try {
      // Store previous value for rollback
      const previousValue = this.context.get(key);
      
      // Set new value
      this.context.set(key, {
        value,
        timestamp: Date.now(),
        updatedBy: agentName,
        version: (previousValue?.version || 0) + 1
      });
      
      // Record in history
      this.history.push({
        action: 'set',
        key,
        value,
        agentName,
        timestamp: Date.now()
      });
      
      // Emit change event
      this.emit('context:changed', {
        key,
        value,
        agentName,
        previousValue: previousValue?.value
      });
      
      // Notify subscribed agents
      this.notifySubscribers(key, value, agentName);
      
    } finally {
      // Release lock
      this.releaseLock(key, agentName);
    }
  }

  /**
   * Get a value from the shared context
   */
  get(key, agentName = 'unknown') {
    const entry = this.context.get(key);
    
    // Record access in history
    this.history.push({
      action: 'get',
      key,
      agentName,
      timestamp: Date.now(),
      found: !!entry
    });
    
    return entry?.value;
  }

  /**
   * Get all values matching a pattern
   */
  getPattern(pattern, agentName = 'unknown') {
    const results = new Map();
    const regex = new RegExp(pattern);
    
    for (const [key, entry] of this.context) {
      if (regex.test(key)) {
        results.set(key, entry.value);
      }
    }
    
    // Record pattern access
    this.history.push({
      action: 'getPattern',
      pattern,
      agentName,
      timestamp: Date.now(),
      matchCount: results.size
    });
    
    return results;
  }

  /**
   * Subscribe to changes for a key or pattern
   */
  subscribe(pattern, callback, agentName = 'unknown') {
    const subscriptionId = `${agentName}_${Date.now()}`;
    
    if (!this.subscriptions.has(pattern)) {
      this.subscriptions.set(pattern, new Map());
    }
    
    this.subscriptions.get(pattern).set(subscriptionId, {
      callback,
      agentName,
      pattern
    });
    
    return subscriptionId;
  }

  /**
   * Unsubscribe from changes
   */
  unsubscribe(subscriptionId) {
    for (const [pattern, subs] of this.subscriptions) {
      if (subs.has(subscriptionId)) {
        subs.delete(subscriptionId);
        if (subs.size === 0) {
          this.subscriptions.delete(pattern);
        }
        return true;
      }
    }
    return false;
  }

  /**
   * Notify subscribers of changes
   */
  notifySubscribers(key, value, updaterAgent) {
    for (const [pattern, subs] of this.subscriptions) {
      const regex = new RegExp(pattern);
      if (regex.test(key)) {
        for (const [id, sub] of subs) {
          if (sub.agentName !== updaterAgent) {
            sub.callback({
              key,
              value,
              updatedBy: updaterAgent,
              pattern: sub.pattern
            });
          }
        }
      }
    }
  }

  /**
   * Acquire lock for a key
   */
  async acquireLock(key, agentName, timeout = 5000) {
    const startTime = performance.now();
    
    while (this.locks.has(key)) {
      if (performance.now() - startTime > timeout) {
        throw new Error(`Lock acquisition timeout for key: ${key}`);
      }
      await this.sleep(10);
    }
    
    this.locks.set(key, {
      agentName,
      acquiredAt: Date.now()
    });
  }

  /**
   * Release lock for a key
   */
  releaseLock(key, agentName) {
    const lock = this.locks.get(key);
    if (lock && lock.agentName === agentName) {
      this.locks.delete(key);
    }
  }

  /**
   * Get shared state for specific domain
   */
  getDomainContext(domain) {
    const domainContext = {};
    const prefix = `${domain}:`;
    
    for (const [key, entry] of this.context) {
      if (key.startsWith(prefix)) {
        const domainKey = key.substring(prefix.length);
        domainContext[domainKey] = entry.value;
      }
    }
    
    return domainContext;
  }

  /**
   * Set domain-specific context
   */
  async setDomainContext(domain, data, agentName) {
    const promises = [];
    
    for (const [key, value] of Object.entries(data)) {
      const fullKey = `${domain}:${key}`;
      promises.push(this.set(fullKey, value, agentName));
    }
    
    await Promise.all(promises);
  }

  /**
   * Get execution metrics
   */
  getMetrics() {
    const metrics = {
      totalKeys: this.context.size,
      totalAccesses: this.history.length,
      accessesByAgent: {},
      updatesByAgent: {},
      mostAccessedKeys: {},
      averageLockWaitTime: 0
    };
    
    // Analyze history
    for (const entry of this.history) {
      // Count by agent
      if (!metrics.accessesByAgent[entry.agentName]) {
        metrics.accessesByAgent[entry.agentName] = 0;
      }
      metrics.accessesByAgent[entry.agentName]++;
      
      // Count updates
      if (entry.action === 'set') {
        if (!metrics.updatesByAgent[entry.agentName]) {
          metrics.updatesByAgent[entry.agentName] = 0;
        }
        metrics.updatesByAgent[entry.agentName]++;
      }
      
      // Track most accessed keys
      if (entry.key) {
        if (!metrics.mostAccessedKeys[entry.key]) {
          metrics.mostAccessedKeys[entry.key] = 0;
        }
        metrics.mostAccessedKeys[entry.key]++;
      }
    }
    
    return metrics;
  }

  /**
   * Create snapshot of current context
   */
  createSnapshot() {
    const snapshot = {
      timestamp: Date.now(),
      data: new Map(),
      locks: new Map(this.locks)
    };
    
    for (const [key, entry] of this.context) {
      snapshot.data.set(key, { ...entry });
    }
    
    return snapshot;
  }

  /**
   * Restore from snapshot
   */
  restoreSnapshot(snapshot) {
    this.context = new Map(snapshot.data);
    this.locks = new Map(snapshot.locks);
    
    this.emit('context:restored', {
      timestamp: snapshot.timestamp
    });
  }

  /**
   * Clear all context
   */
  clear() {
    const previousSize = this.context.size;
    this.context.clear();
    this.locks.clear();
    
    this.history.push({
      action: 'clear',
      timestamp: Date.now(),
      clearedItems: previousSize
    });
    
    this.emit('context:cleared');
  }

  /**
   * Get context summary
   */
  getSummary() {
    const summary = {
      totalKeys: this.context.size,
      domains: new Set(),
      agents: new Set(),
      lastUpdate: null
    };
    
    for (const [key, entry] of this.context) {
      // Extract domain from key
      const domain = key.split(':')[0];
      summary.domains.add(domain);
      
      // Track agents
      summary.agents.add(entry.updatedBy);
      
      // Track last update
      if (!summary.lastUpdate || entry.timestamp > summary.lastUpdate) {
        summary.lastUpdate = entry.timestamp;
      }
    }
    
    return {
      ...summary,
      domains: Array.from(summary.domains),
      agents: Array.from(summary.agents)
    };
  }

  /**
   * Export context as JSON
   */
  export() {
    const data = {};
    
    for (const [key, entry] of this.context) {
      data[key] = {
        value: entry.value,
        metadata: {
          timestamp: entry.timestamp,
          updatedBy: entry.updatedBy,
          version: entry.version
        }
      };
    }
    
    return JSON.stringify(data, null, 2);
  }

  /**
   * Import context from JSON
   */
  import(jsonData) {
    const data = JSON.parse(jsonData);
    
    for (const [key, item] of Object.entries(data)) {
      this.context.set(key, {
        value: item.value,
        timestamp: item.metadata?.timestamp || Date.now(),
        updatedBy: item.metadata?.updatedBy || 'import',
        version: item.metadata?.version || 1
      });
    }
    
    this.emit('context:imported', {
      keyCount: Object.keys(data).length
    });
  }

  /**
   * Helper: Sleep function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance
let instance = null;

/**
 * Get shared context instance
 */
function getSharedContext() {
  if (!instance) {
    instance = new SharedContextManager();
  }
  return instance;
}

module.exports = {
  SharedContextManager,
  getSharedContext
};