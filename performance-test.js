import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PerformanceTester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.results = {
            timestamp: new Date().toISOString(),
            testResults: [],
            screenshots: [],
            bundleAnalysis: {
                mainBundle: null,
                chunks: [],
                totalSize: 0
            },
            navigationTimings: {},
            networkAnalysis: [],
            inertiaHeaders: []
        };
    }

    async init() {
        console.log('🚀 Starting Performance Testing Suite...');
        this.browser = await puppeteer.launch({
            headless: false, // Keep visible for screenshots
            devtools: true,
            defaultViewport: { width: 1920, height: 1080 },
            args: [
                '--disable-web-security',
                '--allow-running-insecure-content',
                '--disable-features=TranslateUI',
                '--no-sandbox'
            ]
        });
        
        this.page = await this.browser.newPage();
        
        // Enable network monitoring
        await this.page.setRequestInterception(true);
        
        this.page.on('request', (request) => {
            // Track all requests
            this.results.networkAnalysis.push({
                url: request.url(),
                method: request.method(),
                headers: request.headers(),
                timestamp: Date.now()
            });
            request.continue();
        });
        
        this.page.on('response', (response) => {
            // Track responses and look for Inertia headers
            const headers = response.headers();
            if (headers['x-inertia'] || headers['x-inertia-version']) {
                this.results.inertiaHeaders.push({
                    url: response.url(),
                    status: response.status(),
                    headers: {
                        'x-inertia': headers['x-inertia'],
                        'x-inertia-version': headers['x-inertia-version'],
                        'content-type': headers['content-type']
                    },
                    timestamp: Date.now()
                });
            }
        });
    }

    async takeScreenshot(name, description) {
        const screenshotPath = path.join(__dirname, 'test-results', `${name}.png`);
        await this.page.screenshot({ 
            path: screenshotPath, 
            fullPage: true 
        });
        
        this.results.screenshots.push({
            name,
            description,
            path: screenshotPath,
            timestamp: Date.now()
        });
        
        console.log(`📸 Screenshot taken: ${name}`);
        return screenshotPath;
    }

    async measurePageLoad(url, testName) {
        console.log(`📊 Measuring page load: ${testName}`);
        
        // Clear cache and navigate
        await this.page.goto('about:blank');
        const startTime = Date.now();
        
        // Navigate and measure
        const response = await this.page.goto(url, { 
            waitUntil: ['networkidle0', 'domcontentloaded'],
            timeout: 30000 
        });
        
        const loadTime = Date.now() - startTime;
        
        // Get performance metrics
        const performanceMetrics = await this.page.evaluate(() => {
            const perfData = performance.getEntriesByType('navigation')[0];
            return {
                domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
                loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
                domInteractive: perfData.domInteractive - perfData.fetchStart,
                firstPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint')?.startTime || 0,
                firstContentfulPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-contentful-paint')?.startTime || 0
            };
        });
        
        // Get JavaScript bundle info
        const jsResources = await this.page.evaluate(() => {
            return performance.getEntriesByType('resource')
                .filter(entry => entry.name.includes('.js'))
                .map(entry => ({
                    name: entry.name,
                    size: entry.transferSize || 0,
                    loadTime: entry.duration
                }));
        });
        
        const result = {
            testName,
            url,
            loadTime,
            performanceMetrics,
            jsResources,
            responseStatus: response.status(),
            timestamp: Date.now()
        };
        
        this.results.testResults.push(result);
        return result;
    }

    async testSPANavigation() {
        console.log('🔄 Testing SPA Navigation...');
        
        // Navigate to login page first
        await this.page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
        
        // Open DevTools Network tab
        const client = await this.page.target().createCDPSession();
        await client.send('Network.enable');
        
        // Take screenshot of login page with dev tools
        await this.takeScreenshot('login-page-devtools', 'Login page with Network tab open');
        
        // Login
        await this.page.type('input[name="email"]', 'admin@example.com');
        await this.page.type('input[name="password"]', 'password');
        
        // Clear network logs and measure navigation
        await client.send('Network.clearBrowserCache');
        const navigationStartTime = Date.now();
        
        await Promise.all([
            this.page.waitForNavigation({ waitUntil: 'networkidle0' }),
            this.page.click('button[type="submit"]')
        ]);
        
        const navigationTime = Date.now() - navigationStartTime;
        
        // Take screenshot of dashboard
        await this.takeScreenshot('dashboard-after-login', 'Dashboard after login showing XHR requests');
        
        // Test subsequent navigation (this should be SPA)
        const spaNavigationStart = Date.now();
        
        // Navigate to organizations or shops page
        const shopLink = await this.page.$('a[href*="shop"]');
        if (shopLink) {
            await shopLink.click();
            await this.page.waitForTimeout(2000); // Wait for SPA navigation
        }
        
        const spaNavigationTime = Date.now() - spaNavigationStart;
        
        await this.takeScreenshot('spa-navigation', 'After SPA navigation');
        
        return {
            initialNavigationTime: navigationTime,
            spaNavigationTime: spaNavigationTime
        };
    }

    async analyzeBundle() {
        console.log('📦 Analyzing Bundle...');
        
        // Get all JavaScript files loaded
        const jsFiles = await this.page.evaluate(() => {
            const scripts = Array.from(document.querySelectorAll('script[src]'));
            return scripts.map(script => ({
                src: script.src,
                async: script.async,
                defer: script.defer
            }));
        });
        
        // Analyze main bundle
        try {
            const buildManifest = await fs.readFile(path.join(__dirname, 'public/build/manifest.json'), 'utf8');
            const manifest = JSON.parse(buildManifest);
            
            this.results.bundleAnalysis = {
                manifest,
                jsFiles,
                totalFiles: Object.keys(manifest).length
            };
        } catch (error) {
            console.log('❌ Could not read build manifest:', error.message);
        }
        
        // Check Vite dev server assets
        try {
            const hotFile = await fs.readFile(path.join(__dirname, 'public/hot'), 'utf8');
            const viteUrl = hotFile.trim();
            
            this.results.bundleAnalysis.viteDevServer = {
                url: viteUrl,
                isDevMode: true
            };
        } catch (error) {
            this.results.bundleAnalysis.isDevMode = false;
        }
        
        return this.results.bundleAnalysis;
    }

    async generateReport() {
        console.log('📋 Generating Performance Report...');
        
        const report = {
            ...this.results,
            summary: {
                totalTests: this.results.testResults.length,
                averageLoadTime: this.results.testResults.length > 0 
                    ? this.results.testResults.reduce((sum, test) => sum + test.loadTime, 0) / this.results.testResults.length 
                    : 0,
                inertiaDetected: this.results.inertiaHeaders.length > 0,
                screenshotsTaken: this.results.screenshots.length,
                recommendations: []
            }
        };
        
        // Generate recommendations
        if (report.summary.averageLoadTime > 3000) {
            report.summary.recommendations.push('Consider optimizing bundle size - average load time is over 3 seconds');
        }
        
        if (!report.summary.inertiaDetected) {
            report.summary.recommendations.push('No Inertia headers detected - verify SPA setup is working correctly');
        }
        
        if (this.results.bundleAnalysis.isDevMode) {
            report.summary.recommendations.push('Running in development mode - build for production to see optimized performance');
        }
        
        // Save report
        const reportPath = path.join(__dirname, 'test-results', 'performance-report.json');
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 Report saved to: ${reportPath}`);
        return report;
    }

    async runFullSuite() {
        try {
            // Create test results directory
            await fs.mkdir(path.join(__dirname, 'test-results'), { recursive: true });
            
            await this.init();
            
            // Test 1: Initial page load
            await this.measurePageLoad('http://localhost:8080/', 'Homepage Load');
            
            // Test 2: Login page load
            await this.measurePageLoad('http://localhost:8080/login', 'Login Page Load');
            
            // Test 3: SPA Navigation
            await this.testSPANavigation();
            
            // Test 4: Bundle Analysis
            await this.analyzeBundle();
            
            // Generate final report
            const report = await this.generateReport();
            
            console.log('✅ Performance testing completed!');
            console.log(`📊 Summary:`);
            console.log(`   - Tests run: ${report.summary.totalTests}`);
            console.log(`   - Average load time: ${report.summary.averageLoadTime}ms`);
            console.log(`   - Inertia detected: ${report.summary.inertiaDetected}`);
            console.log(`   - Screenshots taken: ${report.summary.screenshotsTaken}`);
            
            if (report.summary.recommendations.length > 0) {
                console.log(`💡 Recommendations:`);
                report.summary.recommendations.forEach(rec => console.log(`   - ${rec}`));
            }
            
            return report;
            
        } catch (error) {
            console.error('❌ Performance testing failed:', error);
            throw error;
        } finally {
            if (this.browser) {
                await this.browser.close();
            }
        }
    }
}

// Run the test if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    const tester = new PerformanceTester();
    tester.runFullSuite()
        .then(report => {
            process.exit(0);
        })
        .catch(error => {
            console.error(error);
            process.exit(1);
        });
}

export default PerformanceTester;