import { test, expect } from '@playwright/test';
import { saveResponse } from '../lib/utils/helpers';
import {
  finalizeTestResult,
  saveTestCaseId,
  saveTestRunResults,
  setupTestCycle,
} from '../lib/setup/zypherSetup';
import ZephyrHelper from '../lib/utils/ZephyrHelper';
import {
  getTestCaseKey,
} from "../lib/utils/baseTest";


let testCycleId: string;
let testCaseId: string | null;

// Ensure authentication for each test
test.beforeEach(async ({ page }, testInfo) => {
  // Fixtures auto-execute when listed
});

test.beforeAll(async ({}, testInfo) => {
  if (!testCycleId) {
    testCycleId = await setupTestCycle();
  }

  const testCaseKey = getTestCaseKey(testInfo);
  if (testCaseKey) {
    testCaseId = await saveTestCaseId(testCaseKey);
    const zephyrHelper = new ZephyrHelper();
    await zephyrHelper.addTestCasesToCycle(testCycleId, [parseInt(testCaseId)]);
    await saveTestRunResults(testCycleId);
  } else {
    throw new Error('Test case key not found in the title.');
  }
});

test.afterEach(async ({ page }, testInfo) => {
  const statusId = testInfo.status === 'passed' ? 5589 : 5590;
  const comment = testInfo.status === 'passed' ? 'Test passed successfully' : 'Test failed';
  const testCaseKey = getTestCaseKey(testInfo);
  if (testCaseKey) {
    // Always use the page (which is now the Invoice4U tab) for finalization
    await finalizeTestResult(testCaseKey, statusId, comment, page, testInfo);
  }
});

test('SXMLV-T1 Verify the smallest VALID XML structure', async ({ page }) => {
  // TODO: implement test
});