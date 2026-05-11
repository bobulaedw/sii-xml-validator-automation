import { test, expect, TestInfo } from '@playwright/test';
// import { AuthHelper } from './authHelper';
// import { InvoiceManagementPage } from '../../pages/InvoiceManagementPage';
import * as fs from 'fs';
import * as path from 'path';
// import { NotesPage } from '../../pages/NotesPage';
// import { InvoiceManagementDataImportPage } from '../../pages/InvoiceManagementDataImportPage';
// import { InvoiceManagementGeneralPage } from '../../pages/InvoiceManagementGeneralPage';
// import { ReleasePopupPage } from '../../pages/ReleasePopupPage';
// import { BookingDataPage } from '../../pages/BookingDataPage';
// import { staticDataMap } from './staticDataMap';
// import { TestData } from '../data/TestData';
// import { getLocaleInfo } from './helpers';

const setupDir = path.join(process.cwd(), 'test-data');
const setupSuccessFile = path.join(setupDir, 'global-setup-success.json');
const setupFailedFile = path.join(setupDir, 'global-setup-failed.json');


// // Extend the base test with authentication and prerequisites
// export const test = base.extend<{
//   barcode: string;
//   testCaseKey: string;
//   testData: TestData;
//   appConfig: { user: string; language: string; country: string };
//   populateCountryAndLanguage: void;
//   populateDataImport050: void;
//   updateStatusFrom050To200: void;
//   updateStatusFrom300To600: void;
//   updateStatusFrom300To400: void;
//   updateStatusFrom400To600: void;
//   creditorDepartmentApproval600To600: void;
//   updateStatusFrom600To900: void;
// }>({
// appConfig: [async ({}, use: (value: { user: string; language: string; country: string }) => Promise<void>) => {
//   await use({
//     user: staticDataMap.users.testuser1,               // default user
//     language: process.env.LANGUAGE || 'en-GB',           // default language from env
//     country: process.env.COUNTRY || 'AT',            // default country from env
//   });
// }, { option: true }],
//   // Add authentication to each test
//   page: async ({ page }, use) => {
//     try {
//       // Check if page/context is still valid before authentication
//       if (!page.context() || page.isClosed()) {
//         throw new Error('Page context is closed before authentication attempt');
//       }

//       // Ensure authentication and get the Invoice4U tab
//       const authenticatedPage = await AuthHelper.ensureAuthenticated(page);
      
//       // Verify authenticated page is valid
//       if (!authenticatedPage || authenticatedPage.isClosed()) {
//         throw new Error('Authentication returned a closed page');
//       }

//       await use(authenticatedPage);
//     } catch (error) {
//       console.error('❌ Page fixture error during authentication:', error);
//       // Don't try to use an invalid page - rethrow to fail the test cleanly
//       throw new Error(`Failed to initialize authenticated page: ${error instanceof Error ? error.message : String(error)}`);
//     }
//   },

//   // Barcode and testCaseKey fixtures - these need to be set in beforeEach
//   barcode: [async ({}, use, testInfo) => {
//     const barcode = await allocateBarcode();
//     await use(barcode);
//   }, { auto: true }],

//   testCaseKey: [async ({}, use, testInfo) => {
//     const testCaseKey = getTestCaseKey(testInfo);
//     if (!testCaseKey) {
//       throw new Error(`Test case key not found in test title: ${testInfo.title}`);
//     }
//     await use(testCaseKey);
//   }, { auto: true }],

//   testData: [async ({ testCaseKey, barcode }, use) => {
//     const testData = new TestData(testCaseKey);
//     testData.invoiceManagement.documentData.setBarcode(barcode);
//     await use(testData);
//   }, { auto: true }],

  
//   // Prerequisite fixtures - only run when explicitly listed
//   populateCountryAndLanguage: async ({ page, appConfig }, use: (value?: void) => Promise<void>) => {
//     const invoiceManagementPage = new InvoiceManagementPage(page);

//     await page.waitForLoadState('load');

//     // Use defaults if any are missing
//     const user = appConfig.user;
//     const language = appConfig.language;
//     const country = appConfig.country;

//     console.log(`🔧 [FIXTURE] populateCountryAndLanguage, user: ${user}, lang: ${language}, country: ${country}`);

//     await invoiceManagementPage.changeUser(user);
//     await invoiceManagementPage.changeLanguage();
//     // await invoiceManagementPage.changeCountry();

//     await page.waitForLoadState('load');
//     await use();
//   },

//   populateDataImport050: async ({ page, barcode, testCaseKey, testData }, use) => {
//     console.log(`🔧 [FIXTURE] populateDataImport050 started for barcode: ${barcode}, testCaseKey: ${testCaseKey}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementDataImportPage = new InvoiceManagementDataImportPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUser(staticDataMap.users.testuser1);
//     await invoiceManagementPage.changeLanguage();
//     await invoiceManagementPage.changeCountry();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.selectTaskStatus(staticDataMap.taskStatus.data_import[shortLang]);
//     await invoiceManagementPage.inputCostCenterRefValues();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.data_import[shortLang]);
//     await invoiceManagementPage.editInvoice();

//     await notesPage.validateIsVisible();
//     await invoiceManagementDataImportPage.openCreditorGrid();

//     await invoiceManagementGeneralPage.generalFieldInputs({
//       accountNumberInput: testData.invoiceManagement.accountAssignment.accountNumber,
//       ccInput: testData.invoiceManagement.accountAssignment.cc,
//       vcInput: testData.invoiceManagement.accountAssignment.vc,
//       vkzInput: testData.invoiceManagement.accountAssignment.vkz,
//       llInput: testData.invoiceManagement.accountAssignment.ll,
//       vlInput: testData.invoiceManagement.accountAssignment.vl,
//       dueDate: testData.invoiceManagement.dueDate.dueDate,
//       documentDate: testData.invoiceManagement.documentData.documentDate,
//       entryDate: testData.invoiceManagement.documentData.entryDate,
//     });

//     await invoiceManagementGeneralPage.inputConstructionSiteValues(
//       testData.invoiceManagement.additionalInformation.constructionSite
//     );

//     await invoiceManagementGeneralPage.inputBookingAmounts(
//       testData.invoiceManagement.bookingAmounts.netAmount,
//       testData.invoiceManagement.bookingAmounts.GrossAmount
//     );
//     await invoiceManagementGeneralPage.inputDocumentNr(
//       testData.invoiceManagement.documentData.documentNumber,
//       testData.invoiceManagement.documentData.barcode
//     );
//     await invoiceManagementGeneralPage.inputOrderNumber(
//       testData.invoiceManagement.additionalInformation.orderNumber
//     );

//     await invoiceManagementGeneralPage.creditorSearch();

//     await invoiceManagementGeneralPage.save();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.in_approval[shortLang]);
//     console.log(`✅ [FIXTURE] populateDataImport050 completed for barcode: ${barcode}`);
//     await use();
//   },

//   updateStatusFrom050To200: async ({ page, barcode, testCaseKey, testData }, use) => {
//     console.log(`🔧 [FIXTURE] updateStatusFrom050To200 started for barcode: ${barcode}, testCaseKey: ${testCaseKey}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementDataImportPage = new InvoiceManagementDataImportPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUser(staticDataMap.users.testuser1);
//     await invoiceManagementPage.changeLanguage();
//     await invoiceManagementPage.changeCountry();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.selectTaskStatus(staticDataMap.taskStatus.data_import[shortLang]);
//     await invoiceManagementPage.inputCostCenterRefValues();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.data_import[shortLang]);
//     await invoiceManagementPage.editInvoice();

//     await notesPage.validateIsVisible();
//     await invoiceManagementDataImportPage.openCreditorGrid();

//     await invoiceManagementGeneralPage.generalFieldInputs({
//       accountNumberInput: testData.invoiceManagement.accountAssignment.accountNumber,
//       ccInput: testData.invoiceManagement.accountAssignment.cc,
//       vcInput: testData.invoiceManagement.accountAssignment.vc,
//       vkzInput: testData.invoiceManagement.accountAssignment.vkz,
//       llInput: testData.invoiceManagement.accountAssignment.ll,
//       vlInput: testData.invoiceManagement.accountAssignment.vl,
//       dueDate: testData.invoiceManagement.dueDate.dueDate,
//       documentDate: testData.invoiceManagement.documentData.documentDate,
//       entryDate: testData.invoiceManagement.documentData.entryDate,
//     });

//     await invoiceManagementGeneralPage.inputConstructionSiteValues(
//       testData.invoiceManagement.additionalInformation.constructionSite
//     );

//     await invoiceManagementGeneralPage.inputBookingAmounts(
//       testData.invoiceManagement.bookingAmounts.netAmount,
//       testData.invoiceManagement.bookingAmounts.GrossAmount
//     );
//     await invoiceManagementGeneralPage.inputDocumentNr(
//       testData.invoiceManagement.documentData.documentNumber,
//       testData.invoiceManagement.documentData.barcode
//     );
//     await invoiceManagementGeneralPage.inputOrderNumber(
//       testData.invoiceManagement.additionalInformation.orderNumber
//     );
//     await invoiceManagementGeneralPage.creditorSearch();

//     await invoiceManagementGeneralPage.save();
//     await invoiceManagementGeneralPage.return();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.in_verification[shortLang]);
//     console.log(`✅ [FIXTURE] updateStatusFrom050To200 completed for barcode: ${barcode}`);
//     await use();
//   },

//   updateStatusFrom300To600: async ({ page, barcode }, use) => {
//     console.log(`🔧 [FIXTURE] updateStatusFrom300To600 started for barcode: ${barcode}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUserNoAPIRequest(staticDataMap.users.testuser2);
//     await invoiceManagementPage.changeLanguageNoAPIRequest();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();

//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.in_approval[shortLang]);

//     await invoiceManagementPage.editInvoice();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.payment_amount_release[shortLang]);
//     console.log(`✅ [FIXTURE] updateStatusFrom300To600 completed for barcode: ${barcode}`);
//     await use();
//   },

//   updateStatusFrom300To400: async ({ page, barcode }, use) => {
//     console.log(`🔧 [FIXTURE] updateStatusFrom300To400 started for barcode: ${barcode}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUserNoAPIRequest(staticDataMap.users.testuser2);
//     await invoiceManagementPage.changeLanguageNoAPIRequest();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();

//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.in_approval[shortLang]);

//     await invoiceManagementPage.editInvoice();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.booking_approval[shortLang]);
//     console.log(`✅ [FIXTURE] updateStatusFrom300To400 completed for barcode: ${barcode}`);
//     await use();
//   },

//   updateStatusFrom400To600: async ({ page, barcode }, use) => {
//     console.log(`🔧 [FIXTURE] updateStatusFrom400To600 started for barcode: ${barcode}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const invoiceManagementDataImportPage = new InvoiceManagementDataImportPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUserNoAPIRequest(staticDataMap.users.testuser1);
//     await invoiceManagementPage.changeLanguageNoAPIRequest();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();

//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.booking_approval[shortLang]);

//     await invoiceManagementPage.editInvoice();
//     await notesPage.validateIsVisible();
//     await invoiceManagementDataImportPage.openCreditorGrid();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.payment_amount_release[shortLang]);
//     console.log(`✅ [FIXTURE] updateStatusFrom400To600 completed for barcode: ${barcode}`);
//     await use();
//   },

//   creditorDepartmentApproval600To600: async ({ page, barcode }, use) => {
//     console.log(`🔧 [FIXTURE] creditorDepartmentApproval600To600 started for barcode: ${barcode}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const invoiceManagementDataImportPage = new InvoiceManagementDataImportPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUserNoAPIRequest(staticDataMap.users.testuser3);
//     await invoiceManagementPage.changeLanguageNoAPIRequest();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();

//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.payment_amount_release[shortLang]);

//     await invoiceManagementPage.editInvoice();
//     await notesPage.validateIsVisible();
//     await invoiceManagementDataImportPage.openCreditorGrid();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.payment_amount_release[shortLang]);
//     console.log(`✅ [FIXTURE] creditorDepartmentApproval600To600 completed for barcode: ${barcode}`);
//     await use();
//   },

//   updateStatusFrom600To900: async ({ page, barcode }, use) => {
//     console.log(`🔧 [FIXTURE] updateStatusFrom600To900 started for barcode: ${barcode}`);
//     const { shortLang } = getLocaleInfo();
//     const notesPage = new NotesPage(page);
//     const invoiceManagementPage = new InvoiceManagementPage(page);
//     const invoiceManagementGeneralPage = new InvoiceManagementGeneralPage(page);
//     const invoiceManagementDataImportPage = new InvoiceManagementDataImportPage(page);
//     const releasePopupPage = new ReleasePopupPage(page);
//     const bookingDataPage = new BookingDataPage(page);

//     await page.waitForLoadState('load');
//     await invoiceManagementPage.changeUserNoAPIRequest(staticDataMap.users.testuser3);
//     await invoiceManagementPage.changeLanguageNoAPIRequest();
//     await page.waitForLoadState('load');

//     await invoiceManagementPage.openInvoiceManagementPage();
//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();

//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.payment_amount_release[shortLang]);

//     await invoiceManagementPage.editInvoice();
//     await notesPage.validateIsVisible();
//     await invoiceManagementDataImportPage.openCreditorGrid();
//     await invoiceManagementGeneralPage.releaseInvoice();
//     await bookingDataPage.checkErrorMessage();
//     await releasePopupPage.releaseInvoice();

//     await invoiceManagementPage.resetSearch();
//     await invoiceManagementPage.expandSearchCriteria();
//     await invoiceManagementPage.searchForBarcode(barcode);
//     await invoiceManagementPage.searchInvoice();
//     await invoiceManagementPage.getGridStatus(staticDataMap.taskStatus.completed[shortLang]);
//     console.log(`✅ [FIXTURE] updateStatusFrom600To900 completed for barcode: ${barcode}`);
//     await use();
//   },
// });

// // Global variable to store captured barcodes
// let globalBarcodeValues: string[] = [];
// let barcodesCaptured = false;
// let barcodeFilePath: string | null = null;
// let currentTestBarcode: string | null = null;

// // Promise-based queue for thread-safe barcode operations
// // This prevents race conditions by ensuring only one operation runs at a time
// let lockPromise: Promise<void> = Promise.resolve();
// let lockResolve: (() => void) | null = null;

// /**
//  * Acquires a lock for barcode operations
//  * Uses a promise queue to ensure atomic operations
//  */
// async function acquireBarcodeLock(): Promise<void> {
//   const previousLock = lockPromise;
//   let releaseLock: () => void;
  
//   lockPromise = new Promise<void>((resolve) => {
//     releaseLock = resolve;
//   });
  
//   lockResolve = releaseLock!;
  
//   // Wait for previous lock to be released
//   await previousLock;
// }

// /**
//  * Releases the barcode lock
//  */
// function releaseBarcodeLock(): void {
//   if (lockResolve) {
//     lockResolve();
//     lockResolve = null;
//   }
// }

// /**
//  * Find the latest barcode file created by global setup
//  * Returns the file path or null if not found
//  */
// function findBarcodeFile(): string | null {
//   const barcodesDir = path.join(process.cwd(), 'test-data', 'barcodes');
  
//   if (!fs.existsSync(barcodesDir)) {
//     return null;
//   }
  
//   const files = fs.readdirSync(barcodesDir)
//     .filter(file => file.startsWith('barcodes_') && file.endsWith('.json'))
//     .map(file => ({
//       name: file,
//       path: path.join(barcodesDir, file),
//       mtime: fs.statSync(path.join(barcodesDir, file)).mtime
//     }))
//     .sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
  
//   return files.length > 0 ? files[0].path : null;
// }

// /**
//  * Ensure barcode file path is set (lazy initialization)
//  * Automatically finds the barcode file created by global setup when needed
//  */
// function ensureBarcodeFilePath(): string | null {
//   if (!barcodeFilePath || !fs.existsSync(barcodeFilePath)) {
//     barcodeFilePath = findBarcodeFile();
//     if (barcodeFilePath) {
//       console.log(`Found barcode file: ${path.basename(barcodeFilePath)}`);
//     }
//   }
//   return barcodeFilePath;
// }


// /**
//  * Mark a barcode as used and remove it from the JSON file
//  */
// export async function markBarcodeAsUsed(barcode: string): Promise<void> {
//   await acquireBarcodeLock();
  
//   try {
//     const filePath = ensureBarcodeFilePath();
//     if (!filePath || !fs.existsSync(filePath)) {
//       console.warn('Cannot mark barcode as used: barcode file not found');
//       return;
//     }
    
//     const fileContent = fs.readFileSync(filePath, 'utf8');
//     const barcodeData = JSON.parse(fileContent);
    
//     if (!barcodeData.barcodes) {
//       return;
//     }
    
//     const index = barcodeData.barcodes.indexOf(barcode);
//     if (index > -1) {
//       barcodeData.barcodes.splice(index, 1);
//       fs.writeFileSync(filePath, JSON.stringify({
//         timestamp: barcodeData.timestamp,
//         barcodes: barcodeData.barcodes
//       }, null, 2));
//       globalBarcodeValues = [...barcodeData.barcodes];
//     }
//   } finally {
//     releaseBarcodeLock();
//   }
// }

// /**
//  * Get an available barcode and mark it as used
//  */
// export async function getAndMarkBarcodeAsUsed(): Promise<string | null> {
//   await acquireBarcodeLock();
  
//   try {
//     const filePath = ensureBarcodeFilePath();
//     if (!filePath || !fs.existsSync(filePath)) {
//       return null;
//     }
    
//     const fileContent = fs.readFileSync(filePath, 'utf8');
//     const barcodeData = JSON.parse(fileContent);
    
//     if (!barcodeData.barcodes?.length) {
//       return null;
//     }
    
//     const barcode = barcodeData.barcodes.shift();
//     fs.writeFileSync(filePath, JSON.stringify({
//       timestamp: barcodeData.timestamp,
//       barcodes: barcodeData.barcodes
//     }, null, 2));
    
//     globalBarcodeValues = [...barcodeData.barcodes];
//     return barcode;
//   } finally {
//     releaseBarcodeLock();
//   }
// }

// /**
//  * Allocate a barcode to the current test (for use in beforeEach)
//  * Reads from file and removes immediately to prevent duplicate allocations
//  * Automatically finds the barcode file created by global setup
//  */
// export async function allocateBarcode(): Promise<string> {
//   await acquireBarcodeLock();
  
//   try {
//     currentTestBarcode = null;
    
//     // Find the barcode file if not already set
//     const filePath = ensureBarcodeFilePath();
//     if (!filePath || !fs.existsSync(filePath)) {
//       throw new Error('No barcode files found. Global setup may have failed.');
//     }
    
//     // Read from file (not memory) to get current state
//     const fileContent = fs.readFileSync(filePath, 'utf8');
//     const barcodeData = JSON.parse(fileContent);
    
//     if (!barcodeData.barcodes?.length) {
//       throw new Error('No barcodes available in barcode file. All barcodes may have been used.');
//     }
    
//     // Get first barcode and remove it
//     const barcode = barcodeData.barcodes.shift();
    
//     // Ensure we got a valid barcode (should never happen due to length check above, but TypeScript needs this)
//     if (!barcode || typeof barcode !== 'string') {
//       throw new Error('Failed to allocate barcode: invalid barcode value');
//     }
    
//     currentTestBarcode = barcode;
    
//     // Write back to file immediately
//     fs.writeFileSync(filePath, JSON.stringify({
//       timestamp: barcodeData.timestamp,
//       barcodes: barcodeData.barcodes
//     }, null, 2));
    
//     // Sync memory
//     globalBarcodeValues = [...barcodeData.barcodes];
    
//     console.log(`Barcode allocated: ${currentTestBarcode} (${barcodeData.barcodes.length} remaining)`);
//     return currentTestBarcode;
//   } finally {
//     releaseBarcodeLock();
//   }
// }

// /**
//  * Get the allocated barcode for the current test
//  */
// export function getAllocatedBarcode(): string | null {
//   return currentTestBarcode;
// }

// /**
//  * Update the JSON file with the current barcode values
//  */
// function updateBarcodeJsonFile(): void {
//   if (barcodeFilePath && fs.existsSync(barcodeFilePath)) {
//     try {
//       const barcodeData = {
//         timestamp: new Date().toISOString(),
//         barcodes: globalBarcodeValues
//       };
      
//       fs.writeFileSync(barcodeFilePath, JSON.stringify(barcodeData, null, 2));
//       console.log(`JSON file updated with ${globalBarcodeValues.length} remaining barcodes`);
//     } catch (error) {
//       console.log(`Error updating barcode JSON file: ${error}`);
//     }
//   }
// }


export { expect } from '@playwright/test';

// Export a function to reset auth state if needed
// export const resetAuthState = () => AuthHelper.resetAuthState();

/**
 * Utility function to extract test case key from test title
 * Only supports format: "I4U-T1 Test Name"
 * @param title - The test title
 * @returns The test case key (e.g., "I4U-T1") or null if not found
 */
export const extractTestCaseKey = (title: string): string | null => {
  // Only match the standard format: "I4U-T1 Test Name"
  const match = title.match(/I4U-T\d+/)?.[0];
  return match || null;
};

/**
 * Utility function to get test case key from TestInfo
 * @param testInfo - The TestInfo object from the test
 * @returns The test case key or null if not found
 */
export const getTestCaseKey = (testInfo: TestInfo): string | null => {
  return extractTestCaseKey(testInfo.title);
}; 

// Global beforeEach to skip tests if global setup failed or didn't complete
// This runs BEFORE test-level fixtures and beforeEach hooks
test.beforeEach(async ({}, testInfo) => {
  try {
    const setupFailed = fs.existsSync(setupFailedFile);
    const setupSucceeded = fs.existsSync(setupSuccessFile);

    if (setupFailed || !setupSucceeded) {
      test.skip(
        true,
        `Skipping test because global setup did not complete successfully (${setupFailed ? 'failed' : 'no success sentinel'})`
      );
      return;
    }
  } catch (err) {
    // If checking the sentinel files fails for any reason, skip to be safe
    test.skip(true, 'Skipping test because global setup sentinel check failed');
    return;
  }
});