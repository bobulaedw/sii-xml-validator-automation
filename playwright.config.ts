import { defineConfig, devices } from "@playwright/test";
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./test-cases",
  /* Run tests in files in parallel */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: !!process.env.CI ? 2 : 1,
  /* Opt out of parallel tests on CI. */
  workers: !!process.env.CI ? 1 : 1,
  /* Global timeout settings */
  timeout: 120000, // 3 minutes for individual tests
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
    ["junit", { outputFile: "test-results/results.xml" }],
    ["list"],
  ],
  outputDir: "test-results",
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL: "https://restful-booker.herokuapp.com",
    extraHTTPHeaders: {
      "Content-Type": "application/json",
    },

    /* Run tests in headed mode (browser will be visible) */
    headless: !!process.env.CI,
    // headless: false,
    navigationTimeout: 30000, // Give navigation 30s
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: process.env.CI ? "off" : "on",
  },
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  /* Configure projects for major browsers */
  projects: [
    {
      name: 'setup',
      testMatch: '**/*.setup.ts',
    },
    {
      name: 'teardown',
      testMatch: '**/*.teardown.ts',
      // No dependencies needed - Playwright automatically runs this after the chromium project completes (via teardown link)
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        trace: process.env.CI ? 'off' : 'off',
        video: process.env.CI ? 'retain-on-failure' : 'on',
        screenshot: process.env.CI ? 'only-on-failure' : 'on',
        storageState: './storage-state/storageState.json',
      },
      dependencies: ['setup'],
      teardown: 'teardown', // Run teardown after all chromium tests complete
    },
  ],
});
