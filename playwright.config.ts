import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "on",
    video: "off",
    headless: true,
    viewport: { width: 390, height: 844 }, // iPhone 14 — matches mobile-first design
  },
  projects: [
    { name: "candidate-qa", testMatch: /qa-candidate\.spec\.ts/ },
    { name: "recruiter-qa", testMatch: /qa-recruiter\.spec\.ts/ },
  ],
});
