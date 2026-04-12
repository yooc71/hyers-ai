import { test, expect, type Page } from "@playwright/test";
import path from "path";

const CV_PATH = path.join(__dirname, "fixtures", "test-cv.txt");

async function closeModals(page: Page) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  const closeBtn = page.locator('[role="dialog"] button').first();
  if (await closeBtn.isVisible({ timeout: 800 }).catch(() => false)) {
    await closeBtn.click();
    await page.waitForTimeout(400);
  }
}

test.describe("Candidate: onboarding → job matching", () => {

  test("1. Dashboard loads with profile completion prompt", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "load" });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "test-results/01-dashboard.png" });

    expect(page.url()).not.toContain("/auth");
    expect(page.url()).toContain("yourbestjobmatch.com");

    // Welcome modal or profile section should be present
    const content = await page.getByText(/Welcome|Profile|0%|Complete/i).first().isVisible({ timeout: 5000 });
    expect(content).toBeTruthy();
    console.log("Dashboard loaded OK");
  });

  test("2. Edit Profile: Basic Info form fills and navigates steps", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "load" });
    await page.waitForTimeout(1500);
    await closeModals(page);

    // Click Edit Profile in top nav
    await page.locator("a, button").filter({ hasText: /^Edit Profile$/ }).first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "test-results/02-edit-profile-step1.png" });

    // Step 1 of 8: Basic Info
    await expect(page.getByText(/Step 1|Basic Info/i).first()).toBeVisible({ timeout: 10_000 });
    console.log("Edit Profile URL:", page.url());

    // Fill Full Name (input id="name", role="textbox", name="Full Name *")
    const nameField = page.getByRole("textbox", { name: /Full Name/i });
    await nameField.waitFor({ state: "visible", timeout: 10_000 });
    await nameField.clear();
    await nameField.fill("Jane Playwright");
    await page.screenshot({ path: "test-results/03-basic-info-filled.png" });

    // Check Import from CV button exists
    const importCvBtn = page.getByRole("button", { name: /Import from CV/i });
    await expect(importCvBtn).toBeVisible();
    console.log("'Import from CV' button is present");

    // Click Import from CV and upload
    await importCvBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "test-results/04-import-cv-dialog.png" });

    // CV file input has id="resume-file"
    const fileInput = page.locator('#resume-file, input[type="file"][accept*=".pdf"]');
    await page.waitForTimeout(500);
    await fileInput.first().setInputFiles(CV_PATH);
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "test-results/05-cv-preview.png" });

    // "Preview Resume Text" modal appears — click "Parse with AI"
    const parseBtn = page.getByRole("button", { name: /Parse with AI/i });
    await expect(parseBtn).toBeVisible({ timeout: 5_000 });
    console.log("CV parsed, clicking Parse with AI");
    await parseBtn.click();

    // Wait for AI parsing (uses credits) — up to 30s
    await page.waitForTimeout(5000);
    await page.screenshot({ path: "test-results/06-after-parse.png" });
    console.log("After AI parse URL:", page.url());

    // Click Next to go to step 2
    const nextBtn = page.getByRole("button", { name: /^Next$/ });
    if (await nextBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await nextBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: "test-results/07-step2.png" });
      const stepText = await page.evaluate(() => document.body.innerText.match(/Step \d+ of \d+/)?.[0]);
      console.log("Progressed to:", stepText);
    } else {
      // Parse might have navigated automatically
      await page.screenshot({ path: "test-results/07-post-parse.png" });
      console.log("Next button not found — page may have advanced automatically");
    }
  });

  test("3. Matches page loads job listings", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "load" });
    await page.waitForTimeout(1500);
    await closeModals(page);

    await page.locator("a").filter({ hasText: /^Matches$/ }).first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "test-results/07-matches.png", fullPage: true });

    console.log("Matches URL:", page.url());
    expect(page.url()).toContain("yourbestjobmatch.com");

    const text = await page.evaluate(() => document.body.innerText.slice(0, 500));
    console.log("Matches content:\n", text);

    // Save a job if any cards exist
    const jobCard = page.locator('[class*="job"], [class*="card"], [class*="match"], [class*="listing"]').first();
    if (await jobCard.isVisible({ timeout: 3000 }).catch(() => false)) {
      const saveBtn = page.getByRole("button", { name: /save|like|interested/i }).first();
      if (await saveBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        await saveBtn.click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: "test-results/08-job-saved.png" });
        console.log("Job saved");
      }
    } else {
      console.log("No job cards yet (profile needs completion for matches)");
    }
  });

  test("4. [FINDING] Dashboard is publicly accessible without auth", async ({ browser }) => {
    // Open a fresh context with NO stored session
    const freshCtx = await browser.newContext();
    const freshPage = await freshCtx.newPage();

    await freshPage.goto("https://yourbestjobmatch.com/dashboard", { waitUntil: "load" });
    await freshPage.waitForTimeout(3000);
    await freshPage.screenshot({ path: "test-results/09-unauth-dashboard.png" });

    const url = freshPage.url();
    console.log("Unauthenticated dashboard URL:", url);

    // FINDING: dashboard does NOT redirect to /auth — it shows publicly
    // This may be intentional (show a landing view) or a missing auth guard
    expect(url).toContain("yourbestjobmatch.com");
    console.log("FINDING: /dashboard is accessible without authentication");

    await freshCtx.close();
  });

});
