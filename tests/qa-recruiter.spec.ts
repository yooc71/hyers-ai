/**
 * QA — Full Recruiter Journey
 * Covers: Login → Jobs list → Job detail → Candidate ranking → Chat → Onboarding
 * Uses seeded account: hr1@hyers.ai / hyers123 (Alex Rivera — NexaTech)
 */
import { test, expect, type Page } from "@playwright/test";

const EMAIL = "hr1@hyers.ai";
const PASS  = "hyers123";
const SS    = (name: string) => `test-results/recruiter/${name}.png`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASS);
  await page.locator('button[type="submit"]').click();
  await page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 15_000 });
  await page.waitForLoadState("domcontentloaded");
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test.describe("Recruiter QA", () => {

  test("01 — Login as recruiter", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("00-login"), fullPage: true });

    await page.locator('input[type="email"]').fill(EMAIL);
    await page.locator('input[type="password"]').fill(PASS);
    await page.locator('button[type="submit"]').click();

    await page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 15_000 });
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("01-post-login"), fullPage: true });
    console.log("Recruiter post-login URL:", page.url());
  });

  test("02 — HR Onboarding page: design & form", async ({ page }) => {
    await login(page);
    await page.goto("/hr/onboarding");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("02-onboarding"), fullPage: true });

    // Check company name field
    const companyInput = page.locator('input[placeholder*="company" i], input[name*="company" i], input[placeholder*="name" i]').first();
    const hasCo = await companyInput.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Company name input visible:", hasCo);

    // Check domain field
    const domainInput = page.locator('input[placeholder*="domain" i], input[type="url"], input[name*="domain" i]').first();
    const hasDomain = await domainInput.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Domain input visible:", hasDomain);

    // Check logo upload (known bug H6 — should be dead)
    const logoArea = page.getByText(/logo|upload/i).first();
    const hasLogo = await logoArea.isVisible({ timeout: 2000 }).catch(() => false);
    console.log("Logo upload area visible:", hasLogo);

    await page.screenshot({ path: SS("02b-onboarding-full"), fullPage: true });
  });

  test("03 — Jobs list page: layout & cards", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("03-jobs-list"), fullPage: true });

    // Check job cards
    const jobCards = page.locator('[class*="job"], [class*="card"]');
    const count = await jobCards.count();
    console.log("Job cards count:", count);

    // Check "Post New Job" button
    const newJobBtn = page.getByRole("button", { name: /post|new job/i });
    const hasNewBtn = await newJobBtn.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Post New Job button:", hasNewBtn);

    // Check status badges
    const activeBadge = page.getByText(/active/i).first();
    const hasBadge = await activeBadge.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Active badge visible:", hasBadge);

    await page.screenshot({ path: SS("03b-jobs-full"), fullPage: true });
  });

  test("04 — Create New Job: 3-step form", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs/new");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("04-new-job-step1"), fullPage: true });

    // Step 1: Job basics
    const titleInput = page.locator('input[placeholder*="title" i], input[name*="title" i]').first();
    if (await titleInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await titleInput.fill("Senior Frontend Engineer");
    }

    await page.screenshot({ path: SS("04b-new-job-filled"), fullPage: true });

    // Try to advance to step 2
    const nextBtn = page.getByRole("button", { name: /next|continue/i }).last();
    if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await nextBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: SS("05-new-job-step2"), fullPage: true });
      console.log("Step 2 URL:", page.url());

      // Step 2: Scoring weights
      const technicalBtn = page.getByText(/technical/i).first();
      if (await technicalBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await technicalBtn.click();
        await page.screenshot({ path: SS("05b-scoring-selected"), fullPage: true });

        const next2 = page.getByRole("button", { name: /next|continue/i }).last();
        if (await next2.isVisible({ timeout: 2000 }).catch(() => false)) {
          await next2.click();
          await page.waitForTimeout(800);
          await page.screenshot({ path: SS("06-new-job-step3-review"), fullPage: true });
          console.log("Step 3 Review URL:", page.url());
        }
      }
    }
  });

  test("05 — Job detail page: candidate ranking", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs/seed_job_1");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("07-job-detail"), fullPage: true });

    // Check ranked candidate cards
    const rankCards = page.locator('[class*="rank"], [class*="candidate"], [class*="card"]');
    const count = await rankCards.count();
    console.log("Rank/candidate card count:", count);

    // Check score display
    const score = page.getByText(/match|score|%/i).first();
    const hasScore = await score.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Score display visible:", hasScore);

    // Check bucket filter tabs
    const bestNow = page.getByText(/best now/i);
    const hasBestNow = await bestNow.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Best Now filter:", hasBestNow);

    await page.screenshot({ path: SS("07b-job-detail-full"), fullPage: true });
  });

  test("06 — Job detail: approve button", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs/seed_job_1");
    await page.waitForLoadState("domcontentloaded");

    const approveBtn = page.getByRole("button", { name: /approve/i }).first();
    const hasApprove = await approveBtn.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Approve button visible:", hasApprove);

    if (hasApprove) {
      await approveBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: SS("08-after-approve"), fullPage: true });
    }

    // Check pass button
    const passBtn = page.getByRole("button", { name: /pass/i }).first();
    const hasPass = await passBtn.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Pass button visible:", hasPass);

    await page.screenshot({ path: SS("08b-action-buttons"), fullPage: true });
  });

  test("07 — Job detail: candidate profile click (known bug C1)", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs/seed_job_1");
    await page.waitForLoadState("domcontentloaded");

    // Try clicking on a candidate card
    const candidateLink = page.locator("a").filter({ hasText: /view|profile|candidate/i }).first();
    const hasLink = await candidateLink.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Candidate profile link visible:", hasLink);

    if (hasLink) {
      await candidateLink.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: SS("09-candidate-profile-click"), fullPage: true });
      console.log("After candidate click URL:", page.url());
    } else {
      // Try clicking the card itself
      const card = page.locator('[class*="card"], [class*="candidate"]').first();
      if (await card.isVisible({ timeout: 2000 }).catch(() => false)) {
        await card.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: SS("09-candidate-card-click"), fullPage: true });
        console.log("After card click URL:", page.url());
      }
    }
  });

  test("08 — Recruiter Chat page: design & send message", async ({ page }) => {
    await login(page);
    // Navigate to seeded conversation
    await page.goto("/hr/chat/seed_conv_1");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("10-chat-page"), fullPage: true });

    // Check message history
    const msgText = page.getByText(/Hi Maya/i);
    const hasMsg = await msgText.isVisible({ timeout: 5000 }).catch(() => false);
    console.log("Seeded messages visible:", hasMsg);

    // Check bias blur on candidate name
    const blurredName = page.locator('[style*="blur"]');
    const blurCount = await blurredName.count();
    console.log("Blurred elements count:", blurCount);

    // Check chat input
    const input = page.locator('input[type="text"], textarea').last();
    const hasInput = await input.isVisible({ timeout: 3000 }).catch(() => false);

    if (hasInput) {
      await input.fill("Hi, this is a test reply from the recruiter!");
      await page.screenshot({ path: SS("11-chat-typed"), fullPage: true });

      const sendBtn = page.getByRole("button", { name: /send/i });
      if (await sendBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await sendBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: SS("12-chat-sent"), fullPage: true });
      }
    }

    await page.screenshot({ path: SS("10b-chat-full"), fullPage: true });
  });

  test("09 — HR nav: tabs & layout (desktop)", async ({ page: rawPage }) => {
    // Test at desktop width too
    const page = rawPage;
    await page.setViewportSize({ width: 1280, height: 900 });
    await login(page);
    await page.goto("/hr/jobs");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("13-hr-nav-desktop"), fullPage: true });

    // Check nav items
    const jobsLink = page.getByRole("link", { name: /jobs/i }).first();
    const hasJobs = await jobsLink.isVisible({ timeout: 2000 }).catch(() => false);
    console.log("Jobs nav link:", hasJobs);

    // Check for Candidates nav (known bug C2 — no onClick)
    const candidatesNav = page.getByRole("button", { name: /candidates/i }).first();
    const hasCandidatesBtn = await candidatesNav.isVisible({ timeout: 2000 }).catch(() => false);
    console.log("Candidates nav button:", hasCandidatesBtn);
    if (hasCandidatesBtn) {
      await candidatesNav.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: SS("14-candidates-nav-click"), fullPage: true });
      console.log("After Candidates click URL:", page.url());
    }
  });

  test("10 — HR nav: mobile bottom tabs", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("15-hr-mobile-nav"), fullPage: true });

    // Check bottom nav items
    const tabs = ["Jobs", "Candidates", "Inbox", "Profile"];
    for (const tab of tabs) {
      const el = page.getByText(new RegExp(`^${tab}$`, "i")).first();
      const visible = await el.isVisible({ timeout: 2000 }).catch(() => false);
      console.log(`Mobile nav tab "${tab}" visible:`, visible);
    }
  });

  test("11 — Second job detail (Verdant Finance)", async ({ page }) => {
    await login(page);
    await page.goto("/hr/jobs/seed_job_3");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("16-job-3-detail"), fullPage: true });

    // Check scored challenge is visible (Daniel Kim's scored challenge)
    const challengeScore = page.getByText(/scored|challenge/i).first();
    const hasScore = await challengeScore.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Challenge score visible:", hasScore);

    await page.screenshot({ path: SS("16b-job-3-full"), fullPage: true });
  });

  test("12 — Landing page design", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("17-landing-desktop"), fullPage: true });

    // Mobile view
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: SS("18-landing-mobile"), fullPage: true });

    // Check CTAs
    const getStarted = page.getByRole("link", { name: /get started|sign up/i }).first();
    const hasGetStarted = await getStarted.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Get started CTA visible:", hasGetStarted);

    // Demo interactive section
    const demoApprove = page.getByRole("button", { name: /approve/i }).first();
    const hasDemo = await demoApprove.isVisible({ timeout: 2000 }).catch(() => false);
    console.log("Demo approve button:", hasDemo);
    if (hasDemo) {
      await demoApprove.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: SS("19-landing-demo-click"), fullPage: true });
    }
  });

});
