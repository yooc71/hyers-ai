import { test as setup, expect } from "@playwright/test";

const CONFIRMED_EMAIL = "pwtest1774300665220@mailinator.com";
const CONFIRMED_PASS = "Tr0ub4dor&5220!";
const AUTH_FILE = "tests/.auth/user.json";

setup("authenticate", async ({ page }) => {
  await page.goto("/auth", { waitUntil: "load" });
  await page.waitForTimeout(1000);

  // Dismiss cookie banner if present
  const cookieBtn = page.getByRole("button", { name: /Accept All/i });
  if (await cookieBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await cookieBtn.click();
    await page.waitForTimeout(800);
  }

  // Close any modals that might have appeared (e.g. from cached state)
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  // Make sure we're on the Sign In form
  const emailInput = page.locator("input[type='email']").first();
  await emailInput.waitFor({ state: "visible", timeout: 10_000 });

  await emailInput.fill(CONFIRMED_EMAIL);
  await page.locator("input[type='password']").first().fill(CONFIRMED_PASS);
  await page.screenshot({ path: "test-results/setup-signin.png" });

  await page.locator("button").filter({ hasText: /^Sign In$/ }).last().click();

  // Wait for navigation away from /auth (could redirect to /dashboard, /, etc.)
  await page.waitForFunction(
    () => !window.location.pathname.startsWith("/auth"),
    { timeout: 15_000 }
  );

  const finalUrl = page.url();
  console.log("Authenticated — redirected to:", finalUrl);
  await page.screenshot({ path: "test-results/setup-post-signin.png" });

  // Verify we're not back on auth
  expect(finalUrl).not.toMatch(/\/auth$/);

  // Save auth state
  await page.context().storageState({ path: AUTH_FILE });
  console.log("Auth state saved →", AUTH_FILE);
});
