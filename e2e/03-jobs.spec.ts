import { test, expect } from '@playwright/test';
import { loginUser, registerUser } from './helpers';

const EMAIL = `jobs-${Date.now()}@test.dev`;
const PASSWORD = 'PlaywrightTest1!';

test.describe('Job Search', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerUser(page, EMAIL, PASSWORD, 'Jobs Tester');
    await page.close();
  });

  test('jobs page loads', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await expect(page.getByRole('heading', { name: /jobs/i })).toBeVisible();
    await expect(page.locator('input[placeholder*="keyword"]')).toBeVisible();
  });

  test('can search for jobs', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software engineer');
    await page.click('button:has-text("Search")');
    // Wait for results (or loading to finish)
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.rounded-card').first()).toBeVisible({ timeout: 15_000 });
    // Results count text should appear
    await expect(page.locator('text=/\\d+ job/i')).toBeVisible({ timeout: 10_000 });
  });

  test('matched jobs load on page enter', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    // After login, fetchMatchedJobs is called automatically
    await page.waitForTimeout(4_000); // allow time for API call
    // Either jobs are shown or the empty state is shown — both are valid
    const hasJobs = await page.locator('.rounded-card').first().isVisible().catch(() => false);
    const hasEmpty = await page.locator('text=/no results|find your next/i').isVisible().catch(() => false);
    expect(hasJobs || hasEmpty).toBe(true);
  });

  test('shows filters panel when filters button clicked', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.click('button:has-text("Filters"), [aria-label*="filter" i]');
    // Use a specific selector — the page has multiple "Job type" mentions (label + tooltip)
    await expect(page.locator('label:has-text("Job type")').first()).toBeVisible();
  });

  test('job card links to detail page', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software developer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    const firstCard = page.locator('a[href^="/jobs/"]').first();
    await firstCard.waitFor({ timeout: 15_000 });
    await firstCard.click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });
  });

  test('job detail page shows job info and proposal generator', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software developer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href^="/jobs/"]').first().click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('text=/AI Cover Letter/i')).toBeVisible();
  });

  test('save to tracker works', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software developer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href^="/jobs/"]').first().click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });
    await page.waitForLoadState('networkidle');
    await page.click('button:has-text("Save to tracker")');
    await expect(page.locator('[aria-live="polite"]')).toContainText(/saved|application/i, { timeout: 8_000 });
  });
});
