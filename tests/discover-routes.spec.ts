import { test } from "@playwright/test";

test.setTimeout(180_000);

const TEST_USER = `pwtest1774300665220`;
const TEST_EMAIL = `${TEST_USER}@mailinator.com`;
const TEST_PASS = `Tr0ub4dor&5220!`;

test("confirm email → sign in → explore onboarding + swipe", async ({ page }) => {
  // ── 1. Confirm email via Mailinator ─────────────────────────────────────
  await page.goto(`https://www.mailinator.com/v4/public/inboxes.jsp?to=${TEST_USER}`, { waitUntil: "load" });
  await page.waitForSelector('td:has-text("Confirm")', { timeout: 30_000 });

  await page.locator('tr:has-text("Confirm")').first().click();
  await page.waitForTimeout(2000);

  // Get "Verify Email" link from iframe — specifically the button-style link
  const emailFrame = page.frameLocator("#html_msg_body").first();
  const confirmLink = await emailFrame
    .locator('a:has-text("Verify Email")')
    .first()
    .getAttribute("href");

  console.log("Confirm link:", confirmLink);

  if (confirmLink) {
    await page.goto(confirmLink, { waitUntil: "load" });
    await page.waitForTimeout(3000);
    console.log("After confirmation URL:", page.url());
    await page.screenshot({ path: "test-results/after-confirmation.png", fullPage: true });
    const text = await page.evaluate(() => document.body.innerText.slice(0, 300));
    console.log("Confirmation page text:", text);
  }

  // ── 2. Sign in ──────────────────────────────────────────────────────────
  await page.goto("https://yourbestjobmatch.com/auth", { waitUntil: "load" });
  await page.waitForTimeout(1500);

  // Dismiss cookie consent if present
  const acceptBtn = page.getByRole("button", { name: /Accept All/i });
  if (await acceptBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await acceptBtn.click();
    await page.waitForTimeout(1000);
  }

  // Sign In tab should be active by default
  await page.locator("#signin-email, input[type='email']").first().fill(TEST_EMAIL);
  await page.locator("#signin-password, input[type='password']").first().fill(TEST_PASS);
  await page.screenshot({ path: "test-results/signin-filled.png" });

  await page.locator('button').filter({ hasText: /^Sign In$/ }).last().click();
  await page.waitForTimeout(5000);

  console.log("Post-signin URL:", page.url());
  await page.screenshot({ path: "test-results/post-signin.png", fullPage: true });
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 800));
  console.log("Post-signin page:\n", bodyText);

  // ── 3. Explore what's on the post-login page ────────────────────────────
  const links = await page.evaluate(() =>
    Array.from(document.querySelectorAll("a, button")).map(el => ({
      text: (el as HTMLElement).innerText.trim().slice(0, 60),
      href: (el as HTMLAnchorElement).href,
    })).filter(x => x.text)
  );
  console.log("Post-signin nav elements:", JSON.stringify(links, null, 2));
});
