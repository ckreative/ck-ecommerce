#!/usr/bin/env node

import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox']
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

// Capture console logs
page.on('console', msg => console.log('PAGE LOG:', msg.text()));
page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

// Login
await page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
await page.waitForSelector('input[type="email"], input[name="email"], #email', { timeout: 5000 });
await page.type('input[type="email"], input[name="email"], #email', 'admin@example.com');
await page.type('input[type="password"], input[name="password"], #password', 'password');
await page.click('button[type="submit"]');
await page.waitForNavigation();

// Direct URLs with actual IDs from database
const urls = {
  products: 'http://localhost:8080/org/fbfa2421-af66-4a41-aab5-48db992a3996/shop/92fa6abb-c95f-4406-8b98-0795b16cafe0/products',
  dashboard: 'http://localhost:8080/org/fbfa2421-af66-4a41-aab5-48db992a3996/shop/92fa6abb-c95f-4406-8b98-0795b16cafe0'
};

// Products page
await page.goto(urls.products);
await new Promise(r => setTimeout(r, 2000));
await page.screenshot({ path: 'products-page.png', fullPage: true });
console.log('✓ Products screenshot: products-page.png');

// Dashboard
await page.goto(urls.dashboard);
await new Promise(r => setTimeout(r, 2000));
await page.screenshot({ path: 'shop-dashboard.png', fullPage: true });
console.log('✓ Dashboard screenshot: shop-dashboard.png');

await browser.close();
console.log('Done!');