import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import FormData from 'form-data';
// Import the writeStorageFile function from zypherSetup.ts
import { writeStorageFile, readStorageFile } from '../setup/zypherSetup';

class ZephyrHelper {
  private zephyrUrl = process.env.ZEPHYR_URL;
  private zephyrToken = process.env.ZEPHYR_TOKEN;
  private projectId = process.env.PROJECT_ID;
  private testCycleId = process.env.TEST_CYCLE_ID;
  private testCycleName = process.env.TEST_CYCLE_NAME;
  private folderId = process.env.TEST_CYCLE_FOLDER_ID;

  constructor() {
    if (!this.zephyrUrl || !this.zephyrToken || !this.projectId || !this.folderId) {
      throw new Error('Zephyr configuration is missing in .env');
    }
  }

  // Function to extract test case key from the test title
  extractTestCaseKeyFromTitle(title: string): string | null {
    console.log(`Extracting test case key from title: "${title}"`);
    const match = title.match(/@CP-T\d+/); // Matches tags like @FSCM-T16, @FSCM-T123
    return match ? match[0].replace('@', '') : null; // Return key without '@'
  }

  // Helper function to perform a single retry if necessary
  private async retryOnce(fn: () => Promise<any>): Promise<any> {
    try {
      return await fn();
    } catch (error) {
      console.warn('Initial attempt failed. Retrying once...');
      return await fn(); // Perform only one retry
    }
  }

  // Function to create a test cycle with a structured name
  async createTestCycle(): Promise<string> {
    if (this.testCycleId) {
      console.log(`Using existing Test Cycle ID: ${this.testCycleId}`);
      return this.testCycleId;
    }

    // Create a formatted date string: YYYY-MM-DD HH:mm
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${(now.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now
      .getHours()
      .toString()
      .padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // Generate the cycle name
    const cycleName = `${this.testCycleName} - ${formattedDate}`;

    const testCycleData = {
      projectId: Number(this.projectId),
      folderId: Number(this.folderId),
      name: cycleName,
      statusId: 928, // Status ID (adjust as necessary)
      plannedStartDate: new Date().toISOString(),
      plannedEndDate: new Date().toISOString(),
    };

    const apiUrl = `${this.zephyrUrl}/testrun`;

    try {
      const response = await this.retryOnce(() =>
        axios.post(apiUrl, testCycleData, {
          headers: {
            Authorization: `Bearer ${this.zephyrToken}`,
            'Content-Type': 'application/json',
          },
        })
      );

      const { id } = response.data;
      console.log(`Created new Test Cycle with ID: ${id}`);
      this.testCycleId = id; // Save for reuse
      return id;
    } catch (error) {
      console.error(
        `Error creating test cycle: ${error.response ? error.response.status : error.message}`
      );
      throw new Error('Failed to create test cycle.');
    }
  }

  // Function to retrieve test case ID by key
  async retrieveTestCaseIdByKey(testCaseKey: string): Promise<number> {
    try {
      const query = `testCase.key IN ('${testCaseKey}')`;
      const response = await axios.get(
        `${this.zephyrUrl}/testcase/search?fields=id,key,name&query=${encodeURIComponent(query)}`,
        {
          headers: { Authorization: `Bearer ${this.zephyrToken}` },
        }
      );

      if (response.data.results.length === 0) {
        throw new Error(`No test case found for key: ${testCaseKey}`);
      }

      const testCase = response.data.results[0];
      console.log(`Retrieved Test Case ID: ${testCase.id}, Key: ${testCase.key}`);
      return testCase.id;
    } catch (error) {
      console.error('Failed to retrieve test case ID:', error.response?.data || error.message);
      throw new Error('Failed to retrieve test case ID.');
    }
  }

  // Function to add test cases to a test cycle
  async addTestCasesToCycle(testRunId: string, testCaseIds: number[]): Promise<void> {
    const jiraUserId = process.env.JIRA_USER_ID; // Retrieve JIRA user ID from .env

    // Prepare the test run items array
    const testRunItems = testCaseIds.map((testCaseId, index) => ({
      index,
      lastTestResult: {
        testCaseId,
        assignedTo: jiraUserId, // Assign test cases to the JIRA user from .env
      },
    }));

    const apiUrl = `${this.zephyrUrl}/testrunitem/bulk/save`;

    const requestBody = {
      testRunId, // Pass the test cycle ID
      addedTestRunItems: testRunItems, // Add the test run items
      updatedTestRunItems: [],
      updatedTestRunItemsIndexes: [],
      deletedTestRunItems: [],
      autoReorder: false,
    };

    try {
      // Perform the API call to add the test cases to the cycle
      const response = await this.retryOnce(() =>
        axios.put(apiUrl, requestBody, {
          headers: {
            Authorization: `Bearer ${this.zephyrToken}`,
            'Content-Type': 'application/json',
          },
        })
      );
      console.log('Test cases added to the test cycle successfully.');
    } catch (error) {
      console.error(
        'Failed to add test cases to the test cycle:',
        error.response?.data || error.message
      );
      throw new Error('Failed to add test cases.');
    }
  }

  async getTestRunItems(testRunId: string): Promise<void> {
    const apiUrl = `${this.zephyrUrl}/testrun/${testRunId}/testrunitems?fields=id,index,$lastTestResult.testCase.id,$lastTestResult.testResultStatusId,$lastTestResult.executionTime`;

    try {
      const response = await axios.get(apiUrl, {
        headers: {
          Authorization: `Bearer ${this.zephyrToken}`,
          'Content-Type': 'application/json',
        },
      });

      const testRunItems = response.data.testRunItems;
      const storageData = readStorageFile(); // Use readStorageFile from zypherSetup

      testRunItems.forEach((item: any) => {
        // Access the $lastTestResult using square bracket notation
        const lastTestResult = item['$lastTestResult'];

        if (lastTestResult && lastTestResult.testCase) {
          // Ensure lastTestResult and testCase are not undefined
          const testCaseId = lastTestResult.testCase.id;
          const testKey = `${lastTestResult.testCase.key}`; // Extract test key like FSCM-T16
          const testResultId = lastTestResult.id; // The ID you're interested in

          // console.log(`Processing test result ID: ${testResultId}`); // Log the test result ID
          // console.log(`Processing test case ID: ${testCaseId}`); // Log the test case ID for verification

          // Store the result and details using the test key
          storageData[testKey] = {
            testID: testCaseId,
            lastTestResultId: lastTestResult.id,
            testResultStatusId: lastTestResult.testResultStatusId,
            executionTime: lastTestResult.executionTime,
            startTime: lastTestResult.startTime,
            endTime: lastTestResult.endTime,
          };
        } else {
          console.warn(`Missing lastTestResult or testCase for item ${item.id}`);
        }
      });

      // Save the updated test results back to the storage
      writeStorageFile(storageData); // Use writeStorageFile from zypherSetup
      console.log('Test run items and results stored successfully.');
    } catch (error) {
      console.error('Failed to retrieve test run items:', error.response?.data || error.message);
      throw new Error('Failed to retrieve test run items.');
    }
  }

  // New function to update test result status
  async updateTestResultStatus(
    testCaseKey: string,
    statusId: number,
    comment: string
  ): Promise<void> {
    const storageData = readStorageFile();
    const testResultId = storageData[testCaseKey]?.lastTestResultId;

    if (!testResultId) {
      throw new Error(`No test result ID found for test case key: ${testCaseKey}`);
    }

    const payload = [
      {
        id: testResultId,
        testResultStatusId: statusId,
        assignedTo: process.env.JIRA_USER_ID,
        userKey: process.env.JIRA_USER_ID,
        comment: comment,
        executionDate: new Date().toISOString(),
        actualEndDate: new Date().toISOString(),
        executionTime: 1800,
        automated: true,
        environment: { name: process.env.ENVIRONMENT ?? 'UAT' },
      },
    ];

    try {
      await axios.put(`${this.zephyrUrl}/testresult`, payload, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${this.zephyrToken}`,
        },
      });
      writeStorageFile({
        [testCaseKey]: { ...storageData[testCaseKey], lastTestResultStatusId: statusId },
      });
      console.log(`Test result updated successfully for ${testCaseKey}`);
    } catch (error) {
      console.error('Error updating test result:', error.message);
    }
  }

  // Enhanced test result update
  async updateTestResultWithMetadata(
    testCaseKey: string,
    statusId: number,
    comment: string,
    metadata: {
      executionTime?: number;
      browser?: string;
      environment?: string;
      screenshot?: string;
      video?: string;
    }
  ): Promise<void> {
    const storageData = readStorageFile();
    const testResultId = storageData[testCaseKey]?.lastTestResultId;

    if (!testResultId) {
      throw new Error(`No test result ID found for test case key: ${testCaseKey}`);
    }

    // Build enhanced comment with evidence
    let enhancedComment = `${comment}\n\nExecution Details:\n- Browser: ${metadata.browser || 'Unknown'}\n- Environment: ${metadata.environment || 'Unknown'}\n- Execution Time: ${
      metadata.executionTime !== undefined ? (metadata.executionTime / 1000).toFixed(2) : 'Unknown'} seconds`;

    if (metadata.screenshot) {
      enhancedComment += `\n- Screenshot: ${metadata.screenshot}`;
    }

    if (metadata.video) {
      enhancedComment += `\n- Video: ${metadata.video}`;
    }

    const payload = [
      {
        id: testResultId,
        testResultStatusId: statusId,
        assignedTo: process.env.JIRA_USER_ID,
        userKey: process.env.JIRA_USER_ID,
        comment: enhancedComment,
        executionDate: new Date().toISOString(),
        actualEndDate: new Date().toISOString(),
        executionTime: metadata.executionTime || 1800,
        automated: true,
        environment: { name: metadata.environment || process.env.ENVIRONMENT || 'UAT' },
      },
    ];

    try {
      await axios.put(`${this.zephyrUrl}/testresult`, payload, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${this.zephyrToken}`,
        },
      });
      writeStorageFile({
        [testCaseKey]: { ...storageData[testCaseKey], lastTestResultStatusId: statusId },
      });
      console.log(`Test result updated successfully for ${testCaseKey}`);
    } catch (error) {
      console.error('Error updating test result:', error.message);
    }
  }

  /**
   * Add attachment to a test result
   * @param testRunId - The test run ID
   * @param filePath - Path to the file to upload
   * @returns Promise<string> - The name of the uploaded attachment or null if failed
   */
  public static async addAttachment(testRunId: number, filePath: string): Promise<string | null> {
    const zephyrUrl = process.env.ZEPHYR_URL;
    const zephyrToken = process.env.ZEPHYR_TOKEN;

    if (!zephyrUrl || !zephyrToken) {
      console.error('Zephyr configuration is missing in .env');
      return null;
    }

    const apiUrl = `${zephyrUrl}/testresult/${testRunId}/attachment`;

    try {
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        console.error(`File not found: ${filePath}`);
        return null;
      }

      // Read file as buffer
      const fileBuffer = fs.readFileSync(filePath);
      const fileName = path.basename(filePath);

      // Create form data
      const form = new FormData();
      form.append('file', fileBuffer, {
        filename: fileName,
        contentType: this.getContentType(fileName),
      });

      // Make the request
      const response = await axios.post(apiUrl, form, {
        headers: {
          Accept: '*/*',
          Authorization: `Bearer ${zephyrToken}`,
          ...form.getHeaders(),
        },
      });

      if (response.status === 200) {
        const attachmentName = response.data.name;
        console.log(`Attachment '${attachmentName}' was added successfully`);
        return attachmentName;
      } else {
        console.error(
          `Attachment couldn't be added to the test result. Status code: ${response.status}`
        );
        return null;
      }
    } catch (error) {
      console.error('Error adding attachment:', error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Get content type based on file extension
   * @param fileName - The name of the file
   * @returns string - The content type
   */
  private static getContentType(fileName: string): string {
    const extension = path.extname(fileName).toLowerCase();

    switch (extension) {
      case '.png':
        return 'image/png';
      case '.jpg':
      case '.jpeg':
        return 'image/jpeg';
      case '.gif':
        return 'image/gif';
      case '.webm':
        return 'video/webm';
      case '.mp4':
        return 'video/mp4';
      case '.avi':
        return 'video/x-msvideo';
      case '.pdf':
        return 'application/pdf';
      case '.txt':
        return 'text/plain';
      case '.json':
        return 'application/json';
      default:
        return 'application/octet-stream';
    }
  }
}

export default ZephyrHelper;
