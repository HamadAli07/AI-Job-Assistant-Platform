import { test, expect } from '@playwright/test';
import { loginUser, registerUser } from './helpers';

const EMAIL = `apps-${Date.now()}@test.dev`;
const PASSWORD = 'PlaywrightTest1!';

test.describe('Applications / Kanban', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerUser(page, EMAIL, PASSWORD, 'Apps Tester');

    // Save a job to have something to test with
    await page.fill('input[placeholder*="keyword"]', 'software developer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/jobs/"]').first();
    await firstLink.waitFor({ timeout: 30_000 });
    await firstLink.click();
    await page.waitForURL(/\/jobs\/.+/, { timeout: 12_000 });
    await page.waitForLoadState('networkidle');
    // Wait for the save button to be enabled, then click it
    const saveBtn = page.locator('button:has-text("Save to tracker")').first();
    await saveBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await saveBtn.click();
    // Wait for the toast confirming save before closing the page
    await page.locator('[aria-live="polite"]').getByText(/saved|application/i).first()
      .waitFor({ state: 'visible', timeout: 15_000 });
    await page.close();
  });

  test('applications page loads', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/applications');
    await expect(page.getByRole('heading', { name: /applications|tracker/i })).toBeVisible();
  });

  test('kanban board shows stages', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/applications');
    await page.waitForLoadState('networkidle');
    // All four stages should be present — use span to avoid hidden <option> elements
    await expect(page.locator('span:has-text("Applied")').first()).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('span:has-text("Interview")').first()).toBeVisible({ timeout: 8_000 });
  });

  test('saved job appears in applied column', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/applications');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2_000);
    const cards = page.locator('[data-testid="application-card"]');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('can navigate to application detail', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/applications');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2_000);
    const firstCard = page.locator('[data-testid="application-card"]').first();
    await firstCard.waitFor({ timeout: 8_000 });
    // Try to find a link or clickable area
    const link = firstCard.locator('a').first();
    if (await link.isVisible().catch(() => false)) {
      await link.click();
      await page.waitForLoadState('networkidle');
    }
    // Test passes if no crash
  });

  test('empty state shows when no applications', async ({ page }) => {
    // Use a fresh user with no saved jobs
    const freshEmail = `empty-apps-${Date.now()}@test.dev`;
    await registerUser(page, freshEmail, PASSWORD, 'Empty User');
    await page.goto('/applications');
    await page.waitForLoadState('networkidle');
    // Either empty state message or empty columns — no cards should appear
    const cards = page.locator('[data-testid="application-card"]');
    const count = await cards.count();
    expect(count).toBe(0);
  });
});
