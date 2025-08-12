#!/usr/bin/env node

/**
 * Quick Debug Tool - Captures browser console errors and screenshots
 * Usage: node .claude/tools/quick-debug.js [url]
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

class QuickDebugger {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.logs = [];
    this.networkErrors = [];
    this.timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  }

  async debug(url = 'http://localhost:8080') {
    console.log('🔍 Quick Debug Tool Starting...');
    console.log(`📍 URL: ${url}`);
    console.log('─'.repeat(60));
    
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1200, height: 800 });
      
      // Set up console message capture
      page.on('console', msg => {
        const type = msg.type();
        const text = msg.text();
        const location = msg.location();
        
        const entry = {
          type,
          text,
          url: location.url,
          line: location.lineNumber,
          column: location.columnNumber,
          timestamp: new Date().toISOString()
        };
        
        if (type === 'error') {
          this.errors.push(entry);
          console.log(`❌ ERROR: ${text}`);
        } else if (type === 'warning') {
          this.warnings.push(entry);
          console.log(`⚠️  WARNING: ${text}`);
        } else {
          this.logs.push(entry);
        }
      });
      
      // Capture page errors
      page.on('pageerror', error => {
        this.errors.push({
          type: 'pageerror',
          text: error.toString(),
          stack: error.stack,
          timestamp: new Date().toISOString()
        });
        console.log(`💥 PAGE ERROR: ${error.toString()}`);
      });
      
      // Capture network failures
      page.on('requestfailed', request => {
        this.networkErrors.push({
          url: request.url(),
          method: request.method(),
          failure: request.failure(),
          timestamp: new Date().toISOString()
        });
        console.log(`🔌 NETWORK ERROR: ${request.url()} - ${request.failure()?.errorText}`);
      });
      
      // Login if at login page
      if (url.includes('localhost')) {
        console.log('\n🔐 Attempting login...');
        await page.goto('http://localhost:8080/login');
        
        try {
          await page.waitForSelector('input[name="email"]', { timeout: 5000 });
          await page.type('input[name="email"]', 'admin@example.com');
          await page.type('input[name="password"]', 'password');
          await page.click('button[type="submit"]');
          await page.waitForNavigation({ timeout: 10000 });
          console.log('✅ Login successful');
        } catch (e) {
          console.log('⏭️  Skipping login (may already be logged in or not required)');
        }
      }
      
      // Navigate to target URL
      console.log(`\n🌐 Navigating to ${url}...`);
      const response = await page.goto(url, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });
      
      console.log(`📊 Response Status: ${response.status()}`);
      
      // Wait a bit for any async errors
      await page.waitForTimeout(3000);
      
      // Take screenshot
      const screenshotPath = `debug-${this.timestamp}.png`;
      await page.screenshot({ 
        path: screenshotPath,
        fullPage: false 
      });
      console.log(`\n📸 Screenshot saved: ${screenshotPath}`);
      
      // Get page metrics
      const metrics = await page.metrics();
      const coverage = await page.evaluate(() => {
        return {
          title: document.title,
          url: window.location.href,
          hasReactErrors: !!document.querySelector('.error-boundary'),
          bodyText: document.body.innerText.substring(0, 200),
          elementsCount: document.querySelectorAll('*').length
        };
      });
      
      // Generate report
      this.generateReport(url, metrics, coverage, screenshotPath);
      
    } finally {
      await browser.close();
    }
  }
  
  generateReport(url, metrics, coverage, screenshotPath) {
    console.log('\n' + '═'.repeat(60));
    console.log('📋 DEBUG REPORT');
    console.log('═'.repeat(60));
    
    console.log('\n📊 Page Info:');
    console.log(`  URL: ${coverage.url}`);
    console.log(`  Title: ${coverage.title}`);
    console.log(`  Elements: ${coverage.elementsCount}`);
    console.log(`  JS Heap: ${Math.round(metrics.JSHeapUsedSize / 1024 / 1024)}MB`);
    
    if (this.errors.length > 0) {
      console.log('\n❌ Errors Found:');
      this.errors.forEach((error, i) => {
        console.log(`\n  ${i + 1}. ${error.text}`);
        if (error.url) {
          console.log(`     Location: ${error.url}:${error.line}:${error.column}`);
        }
        if (error.stack) {
          console.log(`     Stack: ${error.stack.split('\n')[1]?.trim()}`);
        }
      });
    } else {
      console.log('\n✅ No JavaScript errors detected');
    }
    
    if (this.warnings.length > 0) {
      console.log(`\n⚠️  Warnings: ${this.warnings.length}`);
    }
    
    if (this.networkErrors.length > 0) {
      console.log('\n🔌 Network Errors:');
      this.networkErrors.forEach(err => {
        console.log(`  - ${err.method} ${err.url}`);
        console.log(`    ${err.failure?.errorText}`);
      });
    }
    
    // Save detailed report
    const reportPath = `debug-report-${this.timestamp}.json`;
    const report = {
      url,
      timestamp: this.timestamp,
      screenshot: screenshotPath,
      metrics,
      coverage,
      errors: this.errors,
      warnings: this.warnings,
      networkErrors: this.networkErrors,
      summary: {
        errorCount: this.errors.length,
        warningCount: this.warnings.length,
        networkErrorCount: this.networkErrors.length,
        jsHeapMB: Math.round(metrics.JSHeapUsedSize / 1024 / 1024)
      }
    };
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n💾 Detailed report saved: ${reportPath}`);
    
    console.log('\n' + '═'.repeat(60));
    console.log('✨ Debug session complete!');
    console.log('═'.repeat(60));
    
    // Exit with error code if errors found
    if (this.errors.length > 0) {
      process.exit(1);
    }
  }
}

// Parse command line arguments
const url = process.argv[2] || 'http://localhost:8080';

// Run debugger
const debugger = new QuickDebugger();
debugger.debug(url).catch(console.error);