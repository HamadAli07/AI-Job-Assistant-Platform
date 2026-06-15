import { test, expect } from '@playwright/test';
import { loginUser, registerUser } from './helpers';

const EMAIL = `profile-${Date.now()}@test.dev`;
const PASSWORD = 'PlaywrightTest1!';

test.describe('Profile', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerUser(page, EMAIL, PASSWORD, 'Profile User');
    await page.close();
  });

  test('profile page loads with existing data', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /profile/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Profile User', { timeout: 10_000 });
  });

  test('can update profile fields', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await expect(page.locator('input[name="fullName"]')).not.toHaveValue('', { timeout: 10_000 });

    await page.fill('input[name="desiredRole"]', 'Senior TypeScript Engineer');
    const skillsInput = page.locator('[data-testid="skills-input"]').first();
    await skillsInput.fill('react');
    await skillsInput.press('Enter');
    await page.click('button:has-text("Save changes")');
    await expect(page.locator('[aria-live="polite"]')).toContainText('saved', { timeout: 8_000 });
  });

  test('save button is disabled when form is pristine', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');
    const saveBtn = page.locator('button:has-text("Save changes")').first();
    await expect(saveBtn).toBeDisabled();
  });

  test('save button enables after editing', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.fill('input[name="fullName"]', 'Updated Name');
    const saveBtn = page.locator('button:has-text("Save changes")').first();
    await expect(saveBtn).toBeEnabled();
  });

  // ── Experience & Education ──────────────────────────────────────────────────

  test('work experience section is visible', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h2:has-text("Work experience")')).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('button:has-text("Add experience")')).toBeVisible();
  });

  test('can add a work experience entry', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Open the add form
    await page.click('button:has-text("Add experience")');
    await expect(page.locator('input[name="title"]')).toBeVisible({ timeout: 5_000 });

    // Fill in the form (use name= to avoid clashes with desiredRole's "Senior Frontend Engineer" placeholder)
    await page.fill('input[name="title"]', 'Software Engineer');
    await page.fill('input[name="company"]', 'Test Company');
    await page.fill('input[name="startDate"]', '2020-01');

    // Save
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('text=Software Engineer')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('text=Test Company')).toBeVisible();
  });

  test('can edit an existing experience', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Check if there's an experience to edit (from previous test)
    const expCard = page.locator('.group').filter({ hasText: 'Test Company' }).first();
    const hasExp = await expCard.isVisible({ timeout: 3_000 }).catch(() => false);
    if (!hasExp) {
      // Add one first
      await page.click('button:has-text("Add experience")');
      await page.fill('input[name="title"]', 'Software Engineer');
      await page.fill('input[name="company"]', 'Test Company');
      await page.fill('input[name="startDate"]', '2020-01');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(page.locator('text=Test Company')).toBeVisible({ timeout: 5_000 });
    }

    // Hover to reveal edit button (first action button in the card)
    const card = page.locator('.group').filter({ hasText: 'Test Company' }).first();
    await card.hover();
    await card.locator('button').first().click();

    // Edit form should appear
    await expect(page.locator('input[name="title"]')).toBeVisible({ timeout: 5_000 });
    // Save without changes
    await page.getByRole('button', { name: 'Save', exact: true }).click();
  });

  test('education section is visible', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h2:has-text("Education")')).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('button:has-text("Add education")')).toBeVisible();
  });

  test('can add an education entry', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    await page.click('button:has-text("Add education")');
    await expect(page.locator('input[name="degree"]')).toBeVisible({ timeout: 5_000 });

    await page.fill('input[name="degree"]', 'BSc Software Engineering');
    await page.fill('input[name="institution"]', 'University of Test');
    await page.fill('input[name="graduationYear"]', '2022');

    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('text=BSc Software Engineering')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('text=University of Test')).toBeVisible();
  });

  test('experience and education persist after save', async ({ page }) => {
    await loginUser(page, EMAIL, PASSWORD);
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Ensure we have experience
    const hasExp = await page.locator('text=Test Company').isVisible({ timeout: 3_000 }).catch(() => false);
    if (!hasExp) {
      await page.click('button:has-text("Add experience")');
      await page.fill('input[name="title"]', 'Software Engineer');
      await page.fill('input[name="company"]', 'Test Company');
      await page.fill('input[name="startDate"]', '2020-01');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
    }

    // Dirty form by changing something minor
    await page.fill('input[name="fullName"]', 'Profile User');
    // Save the profile
    await page.click('button[type="submit"]:has-text("Save")');
    await expect(page.locator('[aria-live="polite"]')).toContainText(/saved/i, { timeout: 8_000 });

    // Reload and check data persisted
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2_000);
    await expect(page.locator('text=Test Company')).toBeVisible({ timeout: 8_000 });
  });
});
