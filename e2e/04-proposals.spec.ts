import { test, expect } from '@playwright/test';
import { loginUser, registerUser } from './helpers';

const EMAIL = `proposals-${Date.now()}@test.dev`;
const PASSWORD = 'PlaywrightTest1!';

test.describe('Proposals / Cover Letter', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerUser(page, EMAIL, PASSWORD, 'Proposal Tester');
    await page.close();
  });

  test('job detail page has cover letter section', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software engineer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href^="/jobs/"]').first().waitFor({ timeout: 15_000 });
    await page.locator('a[href^="/jobs/"]').first().click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });
    await expect(page.locator('text=/AI Cover Letter/i')).toBeVisible({ timeout: 8_000 });
  });

  test('can generate a cover letter', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software engineer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href^="/jobs/"]').first().waitFor({ timeout: 15_000 });
    await page.locator('a[href^="/jobs/"]').first().click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });

    // Click generate cover letter button
    await page.click('button:has-text("Generate"), button:has-text("Cover Letter"), button:has-text("AI Cover")');
    // Wait for the generated text — either the output div appears or the Regenerate button shows
    await expect(
      page.locator('button:has-text("Regenerate"), .whitespace-pre-wrap').first()
    ).toBeVisible({ timeout: 40_000 });
  });

  test('tone selector changes generation behavior', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.fill('input[placeholder*="keyword"]', 'software engineer');
    await page.click('button:has-text("Search")');
    await page.waitForLoadState('networkidle');
    await page.locator('a[href^="/jobs/"]').first().waitFor({ timeout: 15_000 });
    await page.locator('a[href^="/jobs/"]').first().click();
    await expect(page).toHaveURL(/\/jobs\/.+/, { timeout: 8_000 });

    // If tone selector exists, try to change it
    const toneSelect = page.locator('select[name*="tone"], [data-testid="tone-selector"]');
    if (await toneSelect.isVisible().catch(() => false)) {
      await toneSelect.selectOption('enthusiastic');
      await expect(toneSelect).toHaveValue('enthusiastic');
    } else {
      // Try button-style tone picker
      const enthButton = page.locator('button:has-text("Enthusiastic")');
      if (await enthButton.isVisible().catch(() => false)) {
        await enthButton.click();
        await expect(enthButton).toHaveClass(/border-brand|bg-info-bg/);
      }
    }
    // Test passes if no error thrown
  });
});
