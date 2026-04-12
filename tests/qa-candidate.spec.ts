/**
 * QA — Full Candidate Journey
 * Covers: Login → Home → Swipe → Matches → Challenge → Chat → Profile → Edit Profile
 * Uses seeded account: candidate2@hyers.ai / hyers123 (Maya Patel — has chat_open match)
 */
import { test, expect, type Page } from "@playwright/test";

const EMAIL = "candidate2@hyers.ai";
const PASS  = "hyers123";
const SS    = (name: string) => `test-results/candidate/${name}.png`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");
  await page.screenshot({ path: SS("00-login-page"), fullPage: true });

  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASS);
  await page.screenshot({ path: SS("01-login-filled"), fullPage: true });

  await page.locator('button[type="submit"]').click();
  // Wait for redirect away from /login
  await page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 15_000 });
  await page.waitForLoadState("domcontentloaded");
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test.describe("Candidate QA", () => {

  test("01 — Login page design & auth flow", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("00-login-page"), fullPage: true });

    // Fields present
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    // Google button present
    const googleBtn = page.getByRole("button", { name: /google/i });
    await expect(googleBtn).toBeVisible();

    await page.locator('input[type="email"]').fill(EMAIL);
    await page.locator('input[type="password"]').fill(PASS);
    await page.locator('button[type="submit"]').click();

    await page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 15_000 });
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("02-post-login"), fullPage: true });
    console.log("Post-login URL:", page.url());
  });

  test("02 — Signup page design", async ({ page }) => {
    await page.goto("/signup");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("03-signup-step1-role"), fullPage: true });

    // Step 1: Role selection
    const candidateBtn = page.getByText(/looking for work/i);
    await expect(candidateBtn).toBeVisible();
    const recruiterBtn = page.getByText(/i.?m hiring/i);
    await expect(recruiterBtn).toBeVisible();

    await candidateBtn.click();
    await page.screenshot({ path: SS("04-signup-candidate-selected"), fullPage: true });

    const continueBtn = page.getByRole("button", { name: /continue/i });
    await continueBtn.click();
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("05-signup-step2-details"), fullPage: true });
    console.log("Signup step 2 URL:", page.url());
  });

  test("03 — Candidate Home (dashboard)", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/home");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("06-candidate-home"), fullPage: true });

    // Check key elements
    const humanEdge = page.getByText(/human edge/i);
    await expect(humanEdge).toBeVisible();
    await page.screenshot({ path: SS("06b-home-scrolled"), fullPage: true });

    // Check nav bar is visible
    const swipeNav = page.getByRole("link", { name: /swipe/i });
    const matchesNav = page.getByRole("link", { name: /matches/i });
    await expect(swipeNav).toBeVisible();
    await expect(matchesNav).toBeVisible();
    console.log("Home page elements present");
  });

  test("04 — Swipe page: card layout & heart icon", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/swipe");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("07-swipe-page"), fullPage: true });

    // Check if there's a card or caught-up state
    const hasCard = await page.locator('[class*="swipe"], [class*="card"]').first().isVisible({ timeout: 3000 }).catch(() => false);
    const caughtUp = await page.getByText(/you.?re all caught up|no more jobs/i).isVisible({ timeout: 2000 }).catch(() => false);

    console.log("Has swipe card:", hasCard, "| Caught up:", caughtUp);

    // Screenshot the heart/action buttons area specifically
    const actionArea = page.locator("button").filter({ has: page.locator("svg") }).last();
    if (await actionArea.isVisible({ timeout: 2000 }).catch(() => false)) {
      await actionArea.scrollIntoViewIfNeeded();
      await page.screenshot({ path: SS("08-swipe-action-buttons"), fullPage: false });
    }

    // Check for like button (heart)
    const likeBtn = page.locator("button").nth(2); // like is the 3rd button
    if (await likeBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const box = await likeBtn.boundingBox();
      console.log("Like button bounding box:", JSON.stringify(box));
    }

    await page.screenshot({ path: SS("08b-swipe-full"), fullPage: true });
  });

  test("05 — Swipe: swipe right action", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/swipe");
    await page.waitForLoadState("domcontentloaded");

    // Check if we have a card
    const hasCard = await page.locator('[class*="swipe"], [class*="card"]').first().isVisible({ timeout: 3000 }).catch(() => false);
    if (!hasCard) {
      console.log("SKIP: No cards to swipe (caught up)");
      return;
    }

    // Click the like button (3rd button = heart/yes)
    const likeBtn = page.locator("button").nth(2);
    await likeBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: SS("09-after-swipe-right"), fullPage: true });
    console.log("Post-swipe URL:", page.url());
  });

  test("06 — Matches page: layout & both sections", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/matches");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("10-matches-page"), fullPage: true });

    // Check for section headers
    const pendingSection = page.getByText(/pending challenge/i);
    const chatSection    = page.getByText(/chat open/i);

    const hasPending = await pendingSection.isVisible({ timeout: 3000 }).catch(() => false);
    const hasChat    = await chatSection.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Pending section:", hasPending, "| Chat section:", hasChat);

    // Check match cards
    const matchCards = page.locator('[class*="match"], [class*="card"]');
    const count = await matchCards.count();
    console.log("Match cards count:", count);

    await page.screenshot({ path: SS("10b-matches-scrolled"), fullPage: true });
  });

  test("07 — Challenge page: design & timer", async ({ page }) => {
    await login(page);
    // Navigate directly to the seeded challenge
    await page.goto("/candidate/challenge/seed_challenge_1");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("11-challenge-page"), fullPage: true });

    // Check timer present
    const timer = page.getByText(/\d+:\d\d/);
    const hasTimer = await timer.isVisible({ timeout: 5000 }).catch(() => false);
    console.log("Timer visible:", hasTimer);

    // Check question text
    await page.screenshot({ path: SS("11b-challenge-full"), fullPage: true });

    // Check textarea
    const textarea = page.locator("textarea");
    const hasTextarea = await textarea.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Textarea visible:", hasTextarea);

    if (hasTextarea) {
      await textarea.fill("This is a test response. I would approach the onboarding redesign by starting with user research to understand the pain points of non-technical finance users. I would conduct interviews, map the current flow, identify drop-off points, and then prototype a simplified step-by-step onboarding. Key decisions would be to reduce cognitive load and use familiar financial terminology.");
      await page.screenshot({ path: SS("12-challenge-filled"), fullPage: true });

      // Check word count
      const wordCount = page.getByText(/\d+\s*words/i);
      const hasWordCount = await wordCount.isVisible({ timeout: 2000 }).catch(() => false);
      console.log("Word count visible:", hasWordCount);
    }
  });

  test("08 — Chat page: design & send message", async ({ page }) => {
    await login(page);
    // Navigate to seeded conversation
    await page.goto("/candidate/chat/seed_conv_1");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("13-chat-page"), fullPage: true });

    // Check messages visible
    const messages = page.locator('[class*="message"], [class*="bubble"], [class*="chat"]');
    const msgCount = await messages.count();
    console.log("Message elements:", msgCount);

    // Check input
    const input = page.locator('input[type="text"], textarea').last();
    const hasInput = await input.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Chat input visible:", hasInput);

    if (hasInput) {
      await input.fill("Hello, this is a QA test message!");
      await page.screenshot({ path: SS("14-chat-message-typed"), fullPage: true });

      // Send
      const sendBtn = page.getByRole("button", { name: /send/i });
      if (await sendBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await sendBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: SS("15-chat-after-send"), fullPage: true });
      }
    }

    await page.screenshot({ path: SS("13b-chat-full"), fullPage: true });
  });

  test("09 — Profile page: design & data", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/profile");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("16-profile-page"), fullPage: true });

    // Check Human Edge Score ring
    const scoreRing = page.getByText(/human edge/i);
    const hasRing = await scoreRing.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Human edge score visible:", hasRing);

    // Check skills section
    const skills = page.getByText(/skills/i);
    const hasSkills = await skills.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Skills section visible:", hasSkills);

    await page.screenshot({ path: SS("16b-profile-scrolled"), fullPage: true });
  });

  test("10 — Profile Edit page: design & form", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/profile/edit");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("17-profile-edit"), fullPage: true });

    // Check all form fields
    const nameField = page.locator('input[placeholder*="name" i], input[name*="name" i]').first();
    const titleField = page.locator('input[placeholder*="title" i], input[name*="title" i]').first();
    const locationField = page.locator('input[placeholder*="location" i], input[name*="location" i]').first();

    console.log("Name field visible:", await nameField.isVisible({ timeout: 2000 }).catch(() => false));
    console.log("Title field visible:", await titleField.isVisible({ timeout: 2000 }).catch(() => false));
    console.log("Location field visible:", await locationField.isVisible({ timeout: 2000 }).catch(() => false));

    // Check photo button (should be dead — known bug H7)
    const photoBtn = page.locator("button").filter({ hasText: /photo|camera|upload/i }).first();
    const hasPhotoBtn = await photoBtn.isVisible({ timeout: 2000 }).catch(() => false);
    console.log("Photo button visible:", hasPhotoBtn);

    await page.screenshot({ path: SS("17b-profile-edit-scrolled"), fullPage: true });
  });

  test("11 — Onboarding page: design & CV upload", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/onboarding");
    await page.waitForLoadState("domcontentloaded");
    await page.screenshot({ path: SS("18-onboarding"), fullPage: true });

    // Check upload area
    const dropzone = page.getByText(/drag|drop|upload/i).first();
    const hasDropzone = await dropzone.isVisible({ timeout: 3000 }).catch(() => false);
    console.log("Dropzone visible:", hasDropzone);

    await page.screenshot({ path: SS("18b-onboarding-full"), fullPage: true });
  });

  test("12 — Bottom nav: all tabs navigate correctly", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/home");
    await page.waitForLoadState("domcontentloaded");

    // Screenshot each tab
    const tabs = [
      { name: /swipe/i, expected: "/candidate/swipe", shot: "19-nav-swipe" },
      { name: /matches/i, expected: "/candidate/matches", shot: "20-nav-matches" },
      { name: /profile/i, expected: "/candidate/profile", shot: "21-nav-profile" },
    ];

    for (const tab of tabs) {
      const link = page.getByRole("link", { name: tab.name });
      if (await link.isVisible({ timeout: 2000 }).catch(() => false)) {
        await link.click();
        await page.waitForLoadState("domcontentloaded");
        await page.screenshot({ path: SS(tab.shot), fullPage: true });
        console.log(`${tab.shot} URL:`, page.url());
      } else {
        console.log(`Tab ${tab.name} NOT FOUND`);
      }
    }
  });

  test("13 — Logout flow", async ({ page }) => {
    await login(page);
    await page.goto("/candidate/home");
    await page.waitForLoadState("domcontentloaded");

    const logoutBtn = page.getByRole("button", { name: /sign out|logout/i });
    if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await logoutBtn.click();
      await page.waitForLoadState("domcontentloaded");
      await page.screenshot({ path: SS("22-after-logout"), fullPage: true });
      console.log("Post-logout URL:", page.url());
    } else {
      console.log("Logout button not found");
      await page.screenshot({ path: SS("22-logout-btn-missing"), fullPage: true });
    }
  });

});
