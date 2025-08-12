import puppeteer from 'puppeteer';

async function testProductionPerformance() {
    const browser = await puppeteer.launch({ 
        headless: true,
        args: ['--no-sandbox'] 
    });
    
    const page = await browser.newPage();
    
    console.log('🏭 Testing Production Build Performance...');
    
    // Test homepage
    const start = Date.now();
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle0' });
    const homepageTime = Date.now() - start;
    
    // Test login page
    const loginStart = Date.now();
    await page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
    const loginTime = Date.now() - loginStart;
    
    // Get performance metrics
    const metrics = await page.evaluate(() => {
        const perfData = performance.getEntriesByType('navigation')[0];
        return {
            domContentLoaded: Math.round(perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart),
            loadComplete: Math.round(perfData.loadEventEnd - perfData.loadEventStart),
            domInteractive: Math.round(perfData.domInteractive - perfData.fetchStart),
        };
    });
    
    // Check bundle sizes loaded
    const jsResources = await page.evaluate(() => {
        return performance.getEntriesByType('resource')
            .filter(entry => entry.name.includes('.js'))
            .map(entry => ({
                name: entry.name.split('/').pop(),
                size: Math.round((entry.transferSize || 0) / 1024), // KB
                loadTime: Math.round(entry.duration)
            }));
    });
    
    console.log('\n📊 Production Performance Results:');
    console.log(`   Homepage Load Time: ${homepageTime}ms`);
    console.log(`   Login Page Load Time: ${loginTime}ms`);
    console.log(`   DOM Content Loaded: ${metrics.domContentLoaded}ms`);
    console.log(`   Load Complete: ${metrics.loadComplete}ms`);
    console.log(`   DOM Interactive: ${metrics.domInteractive}ms`);
    
    console.log('\n📦 JavaScript Bundles Loaded:');
    jsResources.forEach(resource => {
        console.log(`   - ${resource.name}: ${resource.size}KB (${resource.loadTime}ms)`);
    });
    
    const totalJSSize = jsResources.reduce((sum, r) => sum + r.size, 0);
    console.log(`   Total JS Size: ${totalJSSize}KB`);
    
    await browser.close();
    
    return {
        homepageTime,
        loginTime,
        metrics,
        jsResources,
        totalJSSize
    };
}

testProductionPerformance().catch(console.error);