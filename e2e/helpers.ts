import { Page } from '@playwright/test';

export const TEST_EMAIL = `pw-test-${Date.now()}@test.dev`;
export const TEST_PASSWORD = 'PlaywrightTest1!';
export const TEST_NAME = 'PW Tester';

const API_BASE = 'http://localhost:5000/api/v1';

/**
 * Registers a user via the UI (or logs in if the email is already taken — Playwright
 * may retry beforeAll on worker restart, so registration must be idempotent).
 *
 * Then programmatically completes onboarding via API (skipping the multi-step wizard)
 * so subsequent dashboard pages load.
 *
 * Flow:
 *   1. Submit /register form → server returns 201 with access token, OR 409 if duplicate
 *   2. If 409: fall back to loginUser (user already exists from prior beforeAll)
 *   3. If 201: capture access token, wait for /onboarding redirect
 *   4. POST /user/complete-onboarding with the bearer token (idempotent on server)
 *   5. Reload — AuthProvider.hydrate() refetches user (now isOnboarded=true)
 *   6. Onboarding layout guard redirects to /jobs
 */
export async function registerUser(page: Page, email = TEST_EMAIL, password = TEST_PASSWORD, name = TEST_NAME) {
  await page.goto('/register', { waitUntil: 'domcontentloaded' });
  await page.fill('[id="fullName"]', name);
  await page.fill('[id="email"]', email);
  await page.fill('[id="password"]', password);
  await page.fill('[id="confirmPassword"]', password);

  // Capture the registration response
  const responsePromise = page.waitForResponse(
    (r) => r.url().includes('/auth/register') && r.request().method() === 'POST',
    { timeout: 30_000 },
  );
  await page.click('button[type="submit"]');
  const response = await responsePromise;

  // If user already exists (e.g. beforeAll retry after worker restart), fall back to login
  if (response.status() === 409) {
    await loginUser(page, email, password);
    return;
  }

  let token: string | undefined;
  try {
    const body = await response.json();
    token = body?.data?.accessToken;
  } catch {
    // ignore — fallback below
  }

  // 'commit' resolves as soon as the URL changes — avoids waiting for slow .well-known requests
  await page.waitForURL('**/onboarding', { timeout: 30_000, waitUntil: 'commit' });

  // Programmatically complete onboarding (skip the multi-step wizard)
  if (token) {
    await page.request.post(`${API_BASE}/user/complete-onboarding`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { profile: { desiredRole: 'developer', skills: ['JavaScript', 'TypeScript'] } },
    });
  }

  // Reload triggers AuthProvider.hydrate() which refetches the user from /user/
  // (now isOnboarded=true). The (onboarding) layout guard then redirects to /jobs.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForURL('**/jobs', { timeout: 30_000, waitUntil: 'commit' });
  // Wait for dashboard chrome (h1) to render — guards against tests racing the spinner.
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30_000 });
}

/**
 * Logs in an existing user. Accepts both onboarded users (→ /jobs) and not-yet-onboarded
 * users (→ /onboarding). For typical E2E setup, registerUser already completed onboarding,
 * so this should land on /jobs.
 *
 * After URL commit, waits for the dashboard to actually render (h1 visible) — otherwise
 * subsequent assertions race with the AuthProvider loading spinner.
 */
export async function loginUser(page: Page, email = TEST_EMAIL, password = TEST_PASSWORD) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.fill('[id="email"]', email);
  await page.fill('[id="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(
    (url) => url.pathname.startsWith('/jobs') || url.pathname.startsWith('/onboarding'),
    { timeout: 45_000, waitUntil: 'commit' },
  );
  // Defensive: if the user somehow landed on /onboarding (not onboarded), navigate to /jobs.
  if (page.url().includes('/onboarding')) {
    await page.goto('/jobs', { waitUntil: 'domcontentloaded' });
  }
  // Wait for the dashboard chrome to render (i.e. the auth loading spinner is gone).
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30_000 });
}

export async function waitForToast(page: Page, text?: string) {
  const locator = text
    ? page.locator('[aria-live="polite"]').getByText(text)
    : page.locator('[aria-live="polite"] > div');
  await locator.first().waitFor({ state: 'visible', timeout: 8_000 });
  return locator.first();
}
