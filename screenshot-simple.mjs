#!/usr/bin/env node

import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

// Login
await page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
await page.waitForSelector('input[type="email"], input[name="email"], #email', { timeout: 5000 });
await page.type('input[type="email"], input[name="email"], #email', 'admin@example.com');
await page.type('input[type="password"], input[name="password"], #password', 'password');
await page.click('button[type="submit"]');
await page.waitForNavigation();

// Go to dashboard first
await page.goto('http://localhost:8080/org/fbfa2421-af66-4a41-aab5-48db992a3996/shop/92fa6abb-c95f-4406-8b98-0795b16cafe0');
await new Promise(r => setTimeout(r, 2000));

// Click on Products in the menu
try {
  await page.click('a[href*="products"], button:has-text("Products"), nav a:has-text("Products")');
  await new Promise(r => setTimeout(r, 3000));
} catch (e) {
  console.log('Could not find Products link, taking screenshot anyway');
}

await page.screenshot({ path: 'products-final.png', fullPage: true });
console.log('✓ Screenshot: products-final.png');

await browser.close();