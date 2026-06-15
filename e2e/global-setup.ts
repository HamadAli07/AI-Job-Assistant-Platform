import { chromium } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

/**
 * Pre-warm all Next.js pages using a real browser so that lazy compilation
 * (server + client JS chunks) finishes before the test suite starts.
 * Without this, the first test to hit each page pays a 15-30s compilation
 * penalty, which can exceed per-test timeouts.
 */
export default async function globalSetup() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  const paths = ['/login', '/register', '/jobs', '/profile', '/proposals', '/applications'];

  for (const p of paths) {
    try {
      await page.goto(`${BASE_URL}${p}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    } catch {
      // Non-fatal — tests will catch real errors when they run
    }
  }

  await ctx.close();
  await browser.close();
}
