import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  
  try {
    console.log('Navigating to login page...');
    await page.goto('http://host.docker.internal:8080/login', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    console.log('Taking screenshot...');
    await page.screenshot({ 
      path: '/var/www/html/login-screenshot.png',
      fullPage: true 
    });
    
    console.log('Screenshot saved as login-screenshot.png');
    
    // Also log if there are any console errors
    page.on('console', msg => console.log('Browser console:', msg.text()));
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
})();