import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function takeScreenshot() {
    let browser;
    try {
        browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        
        const page = await browser.newPage();
        
        // Set viewport to a common desktop size
        await page.setViewport({ width: 1280, height: 720 });
        
        // Listen for console messages
        page.on('console', msg => {
            console.log('Console:', msg.type(), msg.text());
        });
        
        // Listen for errors
        page.on('pageerror', error => {
            console.log('Page error:', error.message);
        });
        
        console.log('Navigating to login page...');
        await page.goto('http://localhost:8080/login', {
            waitUntil: 'networkidle2',
            timeout: 30000
        });
        
        // Wait for the page to fully render and for any React/Vite loading
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Wait for the main app div to appear (React app container)
        try {
            await page.waitForSelector('#app', { timeout: 10000 });
            console.log('React app container found');
        } catch (error) {
            console.log('React app container not found, proceeding anyway');
        }
        
        // Wait a bit more for content to load
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Check if the page has the dark theme class
        const htmlClass = await page.evaluate(() => document.documentElement.className);
        console.log('HTML classes:', htmlClass);
        
        // Check for any loading states
        const bodyContent = await page.evaluate(() => document.body.innerText);
        console.log('Page content preview:', bodyContent.substring(0, 200));
        
        // Take screenshot
        const screenshotPath = path.join(__dirname, 'login-page.png');
        await page.screenshot({ 
            path: screenshotPath,
            fullPage: true 
        });
        
        console.log(`Screenshot saved to: ${screenshotPath}`);
        
        // Also capture any console errors
        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.log('Console error:', msg.text());
            }
        });
        
        // Check if login form elements exist
        const hasEmailField = await page.$('input[name="email"]') !== null;
        const hasPasswordField = await page.$('input[name="password"]') !== null;
        const hasSubmitButton = await page.$('button[type="submit"]') !== null;
        
        console.log('Login form elements check:');
        console.log('- Email field:', hasEmailField ? '✓' : '✗');
        console.log('- Password field:', hasPasswordField ? '✓' : '✗');
        console.log('- Submit button:', hasSubmitButton ? '✓' : '✗');
        
        // Get page title
        const title = await page.title();
        console.log('Page title:', title);
        
    } catch (error) {
        console.error('Error taking screenshot:', error);
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

takeScreenshot();