import { test, expect } from '@playwright/test';
import { TEST_EMAIL, TEST_PASSWORD, TEST_NAME, registerUser, loginUser } from './helpers';

const EMAIL = `auth-${Date.now()}@test.dev`;

test.describe('Authentication', () => {
  test('register page loads', async ({ page }) => {
    await page.goto('/register');
    await expect(page).toHaveTitle(/JobAI/);
    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible();
  });

  test('register with valid credentials', async ({ page }) => {
    await registerUser(page, EMAIL);
    await expect(page).toHaveURL(/\/jobs/);
    // Sidebar should show the user's name
    await expect(page.locator('aside')).toContainText(TEST_NAME);
  });

  test('register fails with duplicate email', async ({ page }) => {
    await page.goto('/register');
    await page.fill('[id="fullName"]', TEST_NAME);
    await page.fill('[id="email"]', EMAIL);
    await page.fill('[id="password"]', TEST_PASSWORD);
    await page.fill('[id="confirmPassword"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    // Should show an error toast
    await expect(page.locator('[aria-live="polite"]')).toContainText(/already in use|exists/i, { timeout: 8_000 });
  });

  test('register fails with weak password', async ({ page }) => {
    await page.goto('/register');
    await page.fill('[id="fullName"]', 'Test');
    await page.fill('[id="email"]', 'weak@test.dev');
    await page.fill('[id="password"]', 'weak');
    await page.fill('[id="confirmPassword"]', 'weak');
    await page.click('button[type="submit"]');
    // Zod client-side error should appear
    await expect(page.locator('.field-error').first()).toBeVisible();
  });

  test('login with valid credentials', async ({ page }) => {
    await loginUser(page, EMAIL);
    await expect(page).toHaveURL(/\/jobs/);
  });

  test('login fails with wrong password', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[id="email"]', EMAIL);
    await page.fill('[id="password"]', 'WrongPass999!');
    await page.click('button[type="submit"]');
    await expect(page.locator('[aria-live="polite"]')).toContainText(/invalid credentials|incorrect/i, { timeout: 8_000 });
  });

  test('logout works', async ({ page }) => {
    await loginUser(page, EMAIL);
    // Sidebar's "Sign out" button opens a confirm dialog
    await page.click('aside button:has-text("Sign out")');
    // Click the confirm button inside the modal
    await page.locator('[role="dialog"] button:has-text("Sign out")').click();
    await expect(page).toHaveURL(/\/login/, { timeout: 12_000 });
  });

  test('unauthenticated redirect to login', async ({ page }) => {
    await page.goto('/jobs', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/login/, { timeout: 30_000 });
  });

  test('session persists on reload', async ({ page }) => {
    await loginUser(page, EMAIL);
    await page.reload({ waitUntil: 'domcontentloaded' });
    // After reload, AuthProvider should restore session via refresh cookie
    await expect(page).toHaveURL(/\/jobs/, { timeout: 30_000 });
  });
});
