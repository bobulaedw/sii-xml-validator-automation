import { test as baseTest, TestInfo } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export class StackTraceHelper {
  private static testResultsDir = 'test-results';

  /**
   * Create stack trace log file for a failed test and return the file path
   * This method is designed to be used with the finalizeTestResult method
   */
  static createTestStackTraceLog(testInfo: TestInfo): string | null {
    try {
      // Only process if test failed
      if (testInfo.status !== 'failed' || !testInfo.error) {
        return null;
      }

      console.log(`Creating stack trace log for failed test: ${testInfo.title}`);

      // Extract test case key from test title
      const testCaseKey = this.extractTestCaseKey(testInfo.title);
      if (!testCaseKey) {
        console.log(`No test case key found in title: ${testInfo.title}`);
        return null;
      }

      console.log(`Extracted test case key: ${testCaseKey}`);

      // Create log file content
      const logContent = this.formatStackTraceLog(testInfo, testCaseKey);

      // Generate log file path
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `${testCaseKey}_${timestamp}_stacktrace.log`;
      const logFilePath = path.join(this.testResultsDir, fileName);

      // Ensure test-results directory exists
      if (!fs.existsSync(this.testResultsDir)) {
        fs.mkdirSync(this.testResultsDir, { recursive: true });
      }

      // Write log file
      fs.writeFileSync(logFilePath, logContent, 'utf8');
      console.log(`Stack trace log created: ${logFilePath}`);

      return logFilePath;

    } catch (error) {
      console.error(`Error creating stack trace log for test ${testInfo.title}:`, error);
      return null;
    }
  }

  /**
   * Extract test case key from test title
   */
  private static extractTestCaseKey(title: string): string | null {
    const match = title.match(/I4U-T\d+/);
    return match ? match[0] : null;
  }

  /**
   * Format stack trace log content
   */
  private static formatStackTraceLog(testInfo: TestInfo, testCaseKey: string): string {
    const timestamp = new Date().toISOString();
    const error = testInfo.error!;

    let logContent = `=== STACK TRACE LOG ===\n`;
    logContent += `Timestamp: ${timestamp}\n`;
    logContent += `Test Case: ${testCaseKey}\n`;
    logContent += `Test Title: ${testInfo.title}\n`;
    logContent += `File: ${testInfo.file}\n`;
    logContent += `Status: ${testInfo.status}\n`;
    logContent += `Duration: ${testInfo.duration}ms\n`;
    logContent += `\n=== ERROR DETAILS ===\n`;
    logContent += `Error Message: ${error.message}\n`;
    logContent += `\n=== STACK TRACE ===\n`;
    logContent += `${error.stack || 'No stack trace available'}\n`;
    logContent += `\n=== END OF LOG ===\n`;

    return logContent;
  }
}

// Export the base test for use in test files
export { test as baseTest } from '@playwright/test';
