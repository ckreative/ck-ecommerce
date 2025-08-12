import puppeteer from 'puppeteer';

async function testInertiaHeaders() {
    const browser = await puppeteer.launch({
        headless: false,
        devtools: true,
        defaultViewport: { width: 1920, height: 1080 }
    });
    
    const page = await browser.newPage();
    
    // Monitor all network activity
    const requests = [];
    const responses = [];
    
    page.on('request', (request) => {
        requests.push({
            url: request.url(),
            method: request.method(),
            headers: request.headers()
        });
    });
    
    page.on('response', (response) => {
        responses.push({
            url: response.url(),
            status: response.status(),
            headers: response.headers()
        });
    });
    
    try {
        console.log('🔍 Testing Inertia.js headers and SPA behavior...');
        
        // Step 1: Navigate to login
        console.log('\n1. Navigating to login page...');
        await page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
        
        // Check for Inertia-specific elements
        const inertiaApp = await page.$('#app');
        console.log(`   - Inertia app container found: ${!!inertiaApp}`);
        
        // Fill login form
        console.log('\n2. Filling login form...');
        await page.type('input[name="email"]', 'admin@example.com');
        await page.type('input[name="password"]', 'password');
        
        // Clear previous requests/responses for cleaner analysis
        requests.length = 0;
        responses.length = 0;
        
        // Submit form and monitor
        console.log('\n3. Submitting login form...');
        await Promise.all([
            page.waitForResponse(response => response.status() === 302 || response.status() === 200),
            page.click('button[type="submit"]')
        ]);
        
        // Wait a bit for any redirects
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        console.log('\n4. Analyzing login submission...');
        console.log(`   Current URL: ${page.url()}`);
        
        // Look for POST request to login
        const loginPost = requests.find(req => 
            req.method === 'POST' && req.url.includes('/login')
        );
        
        if (loginPost) {
            console.log('   - Login POST request found');
            console.log('   - POST headers:', loginPost.headers);
        }
        
        // Look for any responses with Inertia headers
        const inertiaResponses = responses.filter(res => 
            res.headers['x-inertia'] || res.headers['x-inertia-version']
        );
        
        console.log(`   - Responses with Inertia headers: ${inertiaResponses.length}`);
        inertiaResponses.forEach(res => {
            console.log(`     * ${res.url} (${res.status}):`, {
                'x-inertia': res.headers['x-inertia'],
                'x-inertia-version': res.headers['x-inertia-version']
            });
        });
        
        // Now test navigation within the app
        console.log('\n5. Testing SPA navigation...');
        requests.length = 0;
        responses.length = 0;
        
        // Try to navigate to a different page (if available)
        const navLinks = await page.$$('a[href*="/"]');
        console.log(`   - Found ${navLinks.length} navigation links`);
        
        if (navLinks.length > 0) {
            // Click the first internal link
            const firstLink = navLinks[0];
            const href = await page.evaluate(el => el.href, firstLink);
            console.log(`   - Clicking link to: ${href}`);
            
            await firstLink.click();
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for potential navigation
            
            console.log(`   - After click, URL: ${page.url()}`);
            
            // Check if this generated any XHR requests (which would indicate SPA behavior)
            const xhrRequests = requests.filter(req => 
                req.headers['x-requested-with'] === 'XMLHttpRequest' ||
                req.headers['x-inertia'] === 'true'
            );
            
            console.log(`   - XHR/Inertia requests during navigation: ${xhrRequests.length}`);
            xhrRequests.forEach(req => {
                console.log(`     * ${req.method} ${req.url}`);
                console.log('       Headers:', req.headers);
            });
        }
        
        // Check current page state
        console.log('\n6. Checking current page state...');
        const title = await page.title();
        console.log(`   - Page title: ${title}`);
        
        const pageProps = await page.evaluate(() => {
            return window.page ? Object.keys(window.page) : 'No window.page found';
        });
        console.log(`   - Inertia page props available: ${pageProps}`);
        
        // Take screenshot for manual inspection
        await page.screenshot({ path: '/Users/ck/Documents/Dev/ck-ecommerce/test-results/manual-test.png', fullPage: true });
        console.log('\n📸 Screenshot saved to test-results/manual-test.png');
        
    } catch (error) {
        console.error('❌ Error during test:', error);
    } finally {
        await browser.close();
    }
}

testInertiaHeaders();