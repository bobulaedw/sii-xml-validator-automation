import fs from 'fs';
import path from 'path';
import ZephyrHelper from '../utils/ZephyrHelper';
import { Page, TestInfo } from '@playwright/test';
import { StackTraceHelper } from '../utils/stackTraceHelper';

const storageFilePath = path.join(__dirname, '../../storage-state/storageZypher.json');
const lockFilePath = path.join(__dirname, '../../storage-state/zypher.lock');
let testCycleId: string | undefined;

// Helper function to read from storageZypher.json
export function readStorageFile(): any {
  if (fs.existsSync(storageFilePath)) {
    return JSON.parse(fs.readFileSync(storageFilePath, 'utf-8'));
  }
  return {};
}

// Helper function to write to storageZypher.json
export function writeStorageFile(data: any) {
  const existingData = readStorageFile();
  const updatedData = { ...existingData, ...data }; // Merge existing data with new data
  fs.writeFileSync(storageFilePath, JSON.stringify(updatedData, null, 2), 'utf-8');
}

// Create a file lock to prevent multiple workers from creating test cycles at the same time
async function acquireLock(timeoutMs = 30_000, staleLockMs = 60_000) {
  const storageDir = path.dirname(lockFilePath);
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }

  const deadline = Date.now() + timeoutMs;
  while (true) {
    try {
      // 'wx' creates the file exclusively — atomic on all platforms, throws EEXIST if it already exists
      const fd = fs.openSync(lockFilePath, 'wx');
      fs.writeSync(fd, process.pid.toString());
      fs.closeSync(fd);
      return; // lock acquired
    } catch (err: any) {
      if (err.code !== 'EEXIST') throw err;

      // Remove stale lock left by a crashed worker
      try {
        const { mtimeMs } = fs.statSync(lockFilePath);
        if (Date.now() - mtimeMs > staleLockMs) {
          fs.unlinkSync(lockFilePath);
          continue;
        }
      } catch {
        // lock file was already removed by another process — retry immediately
        continue;
      }

      if (Date.now() >= deadline) {
        throw new Error(`acquireLock timed out after ${timeoutMs}ms — possible deadlock`);
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
}

function releaseLock() {
  if (fs.existsSync(lockFilePath)) {
    fs.unlinkSync(lockFilePath);
  }
}

// Function to create or reuse the test cycle
export async function setupTestCycle() {
  await acquireLock(); // Acquire lock before accessing storageZypher.json

  const storageData = readStorageFile();
  testCycleId = storageData.testCycleId;

  if (testCycleId) {
    console.log(`Reusing existing Test Cycle ID: ${testCycleId}`);
    releaseLock(); // Release lock as the cycle ID is reused
    return testCycleId;
  }

  // If no existing cycle, create a new one
  const zephyrHelper = new ZephyrHelper();
  testCycleId = await zephyrHelper.createTestCycle();
  console.log(`Created new Test Cycle with ID: ${testCycleId}`);

  // Store the test cycle ID in storageZypher.json for future use
  writeStorageFile({ testCycleId });

  releaseLock(); // Release the lock after writing the file
  return testCycleId;
}

// Function to save test case ID by key and return it as a string
export async function saveTestCaseId(testCaseKey: string): Promise<string> {
  const zephyrHelper = new ZephyrHelper();
  const testCaseId = await zephyrHelper.retrieveTestCaseIdByKey(testCaseKey);

  // Save test case ID to storage
  writeStorageFile({ [testCaseKey]: testCaseId });
  console.log(`Saved Test Case ID: ${testCaseId} for Key: ${testCaseKey}`);

  // Convert the test case ID to a string before returning
  return testCaseId.toString();

}

// After adding test cases, add this function call to retrieve test run items
export async function saveTestRunResults(testRunId: string) {
  const zephyrHelper = new ZephyrHelper();
  
  // Retrieve test run items and store results
  await zephyrHelper.getTestRunItems(testRunId);
}

// Helper function to take screenshot and video on test failure
async function captureFailureEvidence(page: Page, testInfo: TestInfo): Promise<{ screenshot?: string; video?: string }> {
  const evidence: { screenshot?: string; video?: string } = {};
  
  // Let Playwright handle screenshots automatically - they're already configured in playwright.config.ts
  // with screenshot: 'only-on-failure', so we just need to find the screenshot file
  try {
    // Playwright saves screenshots in the test-results directory
    // The screenshot path can be found in testInfo.attachments or by searching the output directory
    const outputDir = testInfo.outputPath('');
    const files = fs.readdirSync(outputDir);
    
    // Look for all screenshot files (Playwright saves them with .png extension)
    const screenshotFiles = files.filter(f => f.endsWith('.png'));
    if (screenshotFiles.length > 0) {
      // Join all screenshot paths with semicolon for multiple files
      evidence.screenshot = screenshotFiles.map(file => path.resolve(outputDir, file)).join(';');
      console.log(`Screenshots found: ${evidence.screenshot}`);
    } else {
      console.log('No screenshot files found in output directory');
    }
  } catch (error) {
    console.error('Failed to find screenshot files:', error);
  }

  // Try to find the video file in the output directory
  try {
    // Playwright saves video in testInfo.outputPath('') directory
    const outputDir = testInfo.outputPath('');
    const files = fs.readdirSync(outputDir);
    const videoFile = files.find(f => f.endsWith('.webm') || f.endsWith('.mp4') || f.endsWith('.avi'));
    if (videoFile) {
      evidence.video = path.resolve(outputDir, videoFile);
      console.log(`Video found: ${evidence.video}`);
    }
  } catch (error) {
    console.error('Failed to find video file:', error);
  }

  return evidence;
}

// Enhanced function to finalize test results with failure evidence
export async function finalizeTestResult(testCaseKey: string, statusId: number, comment: string, page?: Page, testInfo?: TestInfo) {
  const zephyrHelper = new ZephyrHelper();
  
  // If test failed and we have page/testInfo, capture evidence
  let attachmentNames: string[] = [];
  if (statusId === 5590 && page && testInfo) { // 5590 is the failed status ID
    console.log('Test failed, capturing evidence...');
    const evidence = await captureFailureEvidence(page, testInfo);
    
    // Get test result ID for attachment upload
    const storageData = readStorageFile();
    const testResultId = storageData[testCaseKey]?.lastTestResultId;
    
    // Upload attachments to Zephyr if test result ID is available
    if (testResultId) {
      if (evidence.screenshot) {
        try {
          // Handle multiple screenshots (separated by semicolon)
          const screenshotPaths = evidence.screenshot.split(';');
          for (const screenshotPath of screenshotPaths) {
            const attachmentName = await ZephyrHelper.addAttachment(parseInt(testResultId), screenshotPath);
            if (attachmentName) {
              attachmentNames.push(`Screenshot: ${attachmentName}`);
              console.log(`Screenshot uploaded to Zephyr: ${attachmentName}`);
            }
          }
        } catch (error) {
          console.error('Failed to upload screenshot to Zephyr:', error);
        }
      }
      
      // Create and upload stack trace log for failed tests
      let logFilePath: string | null = null;
      try {
        console.log('Creating stack trace log for failed test...');
        logFilePath = StackTraceHelper.createTestStackTraceLog(testInfo);
        if (logFilePath) {
          console.log('Stack trace log created successfully');
        }
      } catch (error) {
        console.error('Failed to create stack trace log:', error);
      }
      
      // Upload log file to Zephyr if created successfully
      if (logFilePath && testResultId) {
        try {
          const logAttachmentName = await ZephyrHelper.addAttachment(parseInt(testResultId), logFilePath);
          if (logAttachmentName) {
            attachmentNames.push(`Stack Trace Log: ${logAttachmentName}`);
            console.log(`Stack trace log uploaded to Zephyr: ${logAttachmentName}`);
          }
        } catch (error) {
          console.error('Failed to upload stack trace log to Zephyr:', error);
        }
      }
      
      // Note: Video upload is handled in afterAll since videos are only written when browser context is closed
    }
    
    // Update test result with metadata including evidence and attachment names
    await zephyrHelper.updateTestResultWithMetadata(testCaseKey, statusId, comment + (attachmentNames.length ? `\n\nAttachments:\n${attachmentNames.join('\n')}` : ''), {
      browser: testInfo.project.name || 'Unknown',
      environment: process.env.ENVIRONMENT || 'UAT',
      executionTime: testInfo.duration || 0,
      screenshot: evidence.screenshot,
      video: evidence.video
    });
  } else {
    // Regular update for passed tests or when no evidence is needed
    await zephyrHelper.updateTestResultWithMetadata(testCaseKey, statusId, comment, {
      browser: testInfo?.project.name || 'Unknown',
      environment: process.env.ENVIRONMENT || 'UAT',
      executionTime: testInfo?.duration || 0
    });
  }
}

// Function to handle video attachments in afterAll
export async function handleVideoAttachments(testCaseKey: string, testInfo: TestInfo): Promise<void> {
  try {
    console.log('Looking for video files in afterAll for test:', testCaseKey);
    
    // Get test result ID for attachment upload
    const storageData = readStorageFile();
    const testResultId = storageData[testCaseKey]?.lastTestResultId;
    
    if (!testResultId) {
      console.log('No test result ID found for video attachment');
      return;
    }
    
    // Look for video files in the test-specific output directory
    const outputDir = testInfo.outputPath('');
    console.log('Checking output directory:', outputDir);
    
    try {
      const files = fs.readdirSync(outputDir);
      console.log('Available files in afterAll:', files);
      
      const videoFiles = files.filter(f => f.endsWith('.webm') || f.endsWith('.mp4') || f.endsWith('.avi'));
      
      if (videoFiles.length > 0) {
        console.log('Found video files for test', testCaseKey, ':', videoFiles);
        
        for (const videoFile of videoFiles) {
          const videoPath = path.resolve(outputDir, videoFile);
          console.log(`Uploading video for test ${testCaseKey}: ${videoPath}`);
          
          try {
            const attachmentName = await ZephyrHelper.addAttachment(parseInt(testResultId), videoPath);
            if (attachmentName) {
              console.log(`Video uploaded to Zephyr for test ${testCaseKey}: ${attachmentName}`);
              
              // Update the test result comment to include the video attachment
              const zephyrHelper = new ZephyrHelper();
              await zephyrHelper.updateTestResultWithMetadata(testCaseKey, 5590, `Test failed\n\nVideo Attachment: ${attachmentName}`, {
                browser: testInfo.project.name || 'Unknown',
                environment: process.env.ENVIRONMENT || 'UAT',
                executionTime: testInfo.duration || 0,
                video: videoPath
              });
            }
          } catch (error) {
            console.error(`Failed to upload video for test ${testCaseKey}:`, error);
          }
        }
      } else {
        console.log(`No video files found for test ${testCaseKey} in directory:`, outputDir);
      }
    } catch (error) {
      console.error(`Error reading output directory for test ${testCaseKey}:`, error);
    }
  } catch (error) {
    console.error('Error handling video attachments:', error);
  }
}