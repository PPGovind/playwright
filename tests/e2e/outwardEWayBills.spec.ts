import { test, expect } from '../../src/fixtures/fixtures.js';
import * as allure from 'allure-js-commons';
import { OutwardEWayBills } from '../../src/pages/saucedemo/OutwardEWayBills.js';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { EWB_DATA } from '../../src/data/ewbData.js';
import { VALID_USER } from '../../src/data/users.js';
import { env } from '../../src/config/env.js';
import { writeData as writeDataToExcel } from '../../src/utils/excelDataDriver.js';

/**
 * Injects a randomized Document No (e.g. Inv<random10>) into the Excel test data file.
 * Identifies the 'Document No' column in the worksheet, updates all payload rows,
 * and writes the modified workbook to disk.
 *
 * @param columnName - The header name to match in row 0 (defaults to 'Document No')
 * @param filenameOrPath - Relative file name in src/data/testData or absolute path
 * @param sheetName - Target worksheet name (defaults to 'EWB Input Data')
 * @returns The generated randomized document number
 */
export function writeData(
  columnName = 'Document No',
  filenameOrPath: string = EWB_DATA.eWaybillTestData,
  sheetName = 'EWB Input Data',
): string {
  return writeDataToExcel(columnName, filenameOrPath, sheetName);
}

test.describe('Outward E-Way Bills End-to-End Suite', { tag: '@ewb' }, () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(120_000);
    await allure.parentSuite('End-to-End (UI)');
    await allure.epic('Taxilla GST & E-Way Bills');
    await allure.feature('Outward E-Way Bills');
    await allure.owner('Quality Engineering');

    // Authenticate if session is not already restored from storageState
    const login = new LoginPage(page);
    await login.goto();
    const isLoginNeeded = await page
      .locator('input#userId')
      .isVisible({ timeout: 4000 })
      .catch(() => false);
    if (isLoginNeeded) {
      await login.login(VALID_USER.username, VALID_USER.password);
      await login.completeTwoFactorAuthentication(
        env.securityAnswer1 ?? 'test',
        env.securityAnswer2 ?? 'test',
      );
    }
  });

  test(
    'TC-EWB-01: Test Case 4 - Initiate Transformation Process with Outward E-Way Bills app',
    { tag: ['@smoke', '@regression'] },
    async ({ page }) => {
      await allure.story(
        'Test Case 4: Initiate Transformation Process with Outward E-Way Bills app',
      );
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Inject randomized Column Document No: into test data >> EWB_QA Input file', async () => {
        const generatedDocNo = writeData(
          'Document No',
          EWB_DATA.eWaybillTestData,
        );
        expect(generatedDocNo).toMatch(/^Inv[A-Za-z0-9]{10}$/);
      });

      await test.step('4. Click on the New Process button and select File Upload', async () => {
        const dialogOpened = await ewb.openFileUploadDialog();
        expect(dialogOpened).toBe(true);
      });

      await test.step('5. In the Select Transformation field, search for and select E-waybill-Inbound-1.03', async () => {
        const transformationSelected = await ewb.selectTransformation(
          EWB_DATA.transformationName,
        );
        expect(transformationSelected).toBe(true);
      });

      await test.step('6. Click on the Add File button and upload Excel test data EWB_QA Input file', async () => {
        const fileUploaded = await ewb.uploadPayloadFile(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileUploaded).toBe(true);
      });

      await test.step('7. Verify that the uploaded file is displayed successfully', async () => {
        const fileDisplayed = await ewb.verifyUploadedFileDisplayed(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileDisplayed).toBe(true);
      });

      await test.step('8. Click on the Initiate Transaction button', async () => {
        const clicked = await ewb.clickInitiateTransaction();
        expect(clicked).toBe(true);
      });

      await test.step('9. Verify that the transformation process is initiated successfully', async () => {
        const processInitiated = await ewb.verifyTransformationInitiated();
        expect(processInitiated).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-02: Consolidated E-Way Bills Generation (consolidatedEWayBills)',
    { tag: '@regression' },
    async ({ page }) => {
      await allure.story('Consolidated E-Way Bills');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Update Document No in consolidated payload', async () => {
        const docNo = writeData(
          'Document No',
          EWB_DATA.consolidatedEWBTestData,
        );
        expect(docNo).toBeDefined();
      });

      await test.step('4. Initiate transformation and select record', async () => {
        await ewb.initiateProcess(
          EWB_DATA.consolidatedEWBTestData,
          EWB_DATA.transformationName,
        );
        await ewb.viewRequest();
        await ewb.selectRecord();
        expect(await ewb.verifyEBN()).toBe(true);
        expect(await ewb.verifyEwbStatus(EWB_DATA.status.generated)).toBe(true);
      });

      await test.step('5. Navigate to Consolidate Report and filter dates', async () => {
        await ewb.navigateToConsolidateReport();
        const searchDone = await ewb.searchConsolidateReport('2021', 'NOV');
        expect(searchDone).toBe(true);
      });

      await test.step('6. Select all records and proceed to Consolidate Now', async () => {
        await ewb.selectAllRecords();
        const consolidateClicked = await ewb.clickOnConsolidateNow();
        expect(consolidateClicked).toBe(true);
      });

      await test.step('7. Enter vehicle and transport details and consolidate', async () => {
        const detailsEntered = await ewb.transportDetails(
          EWB_DATA.defaultTransportDetails,
        );
        expect(detailsEntered).toBe(true);
      });

      await test.step('8. Verify consolidation success banner', async () => {
        const verified = await ewb.verifyConsolidationSuccessful();
        expect(verified).toBe(true);
      });

      await test.step('9. Select record, refresh and download CEWB Invoice', async () => {
        await ewb.selectRecord();
        await ewb.refresh();
        expect(await ewb.verifyEwbStatus(EWB_DATA.status.generated)).toBe(true);
        await ewb.reportsDropdown();
        const downloaded = await ewb.downloadCEWBInvoice();
        expect(downloaded).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-03: E-Way Bill Error Report Workflow (eWayBillErrorReport)',
    { tag: '@regression' },
    async ({ page }) => {
      await allure.story('Error Reporting and Notification');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app', async () => {
        await ewb.openAppWithProcessNow(EWB_DATA.appName, EWB_DATA.appCategory);
      });

      await test.step('3. Inject Document No into error report payload', async () => {
        const docNo = writeData('Document No', EWB_DATA.eWBErrorReportTestData);
        expect(docNo).toBeDefined();
      });

      await test.step('4. Initiate process and select record', async () => {
        await ewb.initiateProcess(
          EWB_DATA.eWBErrorReportTestData,
          EWB_DATA.transformationName,
        );
        await ewb.viewRequest();
        await ewb.selectRecord();
      });

      await test.step('5. Verify EBN and New/Inprogress status', async () => {
        expect(await ewb.verifyEBN()).toBe(true);
        expect(await ewb.verifyEwbStatus(EWB_DATA.status.newOrInProgress)).toBe(
          true,
        );
      });

      await test.step('6. Download Error Report with date filter', async () => {
        await ewb.downloadErrorReport();
        await ewb.downloadReport('2021', 'NOV');
      });

      await test.step('7. Verify error report mail dispatch confirmation', async () => {
        const mailSent = await ewb.verifyErrorReportMail();
        expect(mailSent).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-04: JSON Download from All Processes (jsonDownload)',
    { tag: '@regression' },
    async ({ page }) => {
      await allure.story('JSON Export');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills via All Processes', async () => {
        const opened = await ewb.openAppWithAllProcesses(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Select record checkbox', async () => {
        const selected = await ewb.selectRecordCheckbox();
        expect(selected).toBe(true);
      });

      await test.step('4. Navigate to JSON Download action', async () => {
        const downloaded = await ewb.navigateToJsonDownload();
        expect(downloaded).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-05: Click on Generate from All Processes',
    { tag: '@regression' },
    async ({ page }) => {
      await allure.story('Click on Generate from All Processes');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Inject randomized Column Document No: into test data >> EWB_QA Input file', async () => {
        const generatedDocNo = writeData(
          'Document No',
          EWB_DATA.eWaybillTestData,
        );
        expect(generatedDocNo).toMatch(/^Inv[A-Za-z0-9]{10}$/);
      });

      await test.step('4. Click on the New Process button and select File Upload', async () => {
        const dialogOpened = await ewb.openFileUploadDialog();
        expect(dialogOpened).toBe(true);
      });

      await test.step('5. In the Select Transformation field, search for and select E-waybill-Inbound-1.03', async () => {
        const transformationSelected = await ewb.selectTransformation(
          EWB_DATA.transformationName,
        );
        expect(transformationSelected).toBe(true);
      });

      await test.step('6. Click on the Add File button and upload Excel test data EWB_QA Input file', async () => {
        const fileUploaded = await ewb.uploadPayloadFile(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileUploaded).toBe(true);
      });

      await test.step('7. Verify that the uploaded file is displayed successfully', async () => {
        const fileDisplayed = await ewb.verifyUploadedFileDisplayed(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileDisplayed).toBe(true);
      });

      await test.step('8. Click on the Initiate Transaction button', async () => {
        const clicked = await ewb.clickInitiateTransaction();
        expect(clicked).toBe(true);
      });

      await test.step('9. Verify that the transformation process is initiated successfully', async () => {
        const processInitiated = await ewb.verifyTransformationInitiated();
        expect(processInitiated).toBe(true);
      });

      await test.step('10. Initiate process and select record', async () => {
        await ewb.viewRequest();
        const selected = await ewb.selectRecordInListPanel();
        expect(selected).toBe(true);
      });

      await test.step('11. Navigate to workflow  Actions and click on Generate', async () => {
        await ewb.clickWorkflowActions();
        const generated = await ewb.clickGenerate();
        expect(generated).toBe(true);

        const snackbarMsg = await ewb.getSnackbarMessage();
        expect(snackbarMsg).toContain(
          'Update Cancel EWay Bill is in progress. Please check notifications for completion event or refresh the page',
        );
      });
    },
  );

  test(
    'TC-EWB-06: Click on Download Report from All Processes',
    { tag: '@regression' },
    async ({ page }) => {
      test.setTimeout(240_000);
      await allure.story('Click on Download Report from All Processes');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Inject randomized Column Document No: into test data >> EWB_QA Input file', async () => {
        const generatedDocNo = writeData(
          'Document No',
          EWB_DATA.eWaybillTestData,
        );
        expect(generatedDocNo).toMatch(/^Inv[A-Za-z0-9]{10}$/);
      });

      await test.step('4. Click on the New Process button and select File Upload', async () => {
        const dialogOpened = await ewb.openFileUploadDialog();
        expect(dialogOpened).toBe(true);
      });

      await test.step('5. In the Select Transformation field, search for and select E-waybill-Inbound-1.03', async () => {
        const transformationSelected = await ewb.selectTransformation(
          EWB_DATA.transformationName,
        );
        expect(transformationSelected).toBe(true);
      });

      await test.step('6. Click on the Add File button and upload Excel test data EWB_QA Input file', async () => {
        const fileUploaded = await ewb.uploadPayloadFile(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileUploaded).toBe(true);
      });

      await test.step('7. Verify that the uploaded file is displayed successfully', async () => {
        const fileDisplayed = await ewb.verifyUploadedFileDisplayed(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileDisplayed).toBe(true);
      });

      await test.step('8. Click on the Initiate Transaction button', async () => {
        const clicked = await ewb.clickInitiateTransaction();
        expect(clicked).toBe(true);
      });

      await test.step('9. Verify that the transformation process is initiated successfully', async () => {
        const processInitiated = await ewb.verifyTransformationInitiated();
        expect(processInitiated).toBe(true);
      });

      await test.step('10. Navigate to Download Report action', async () => {
        const navigated = await ewb.navigateToDownloadReport();
        expect(navigated).toBe(true);
      });

      await test.step('11. Download Error Report with date filter', async () => {
        const downloaded = await ewb.downloadReport('2021', 'NOV');
        expect(downloaded).toBe(true);
      });

      await test.step('12. Click on link : Click here to generate reports', async () => {
        const clicked = await ewb.clickClickHereToGenerateReports();
        expect(clicked).toBe(true);
      });

      await test.step(
        '13. Click on Select Extension to open the dropdown menu, then download all the reports available in the dashboard.',
        async () => {
          const opened = await ewb.clickSelectExtension();
          expect(opened).toBe(true);
        },
      );

      await test.step(
        '14. Report has been downloaded. To refer the same reports clickView Reports snack bar message getting on UI. click on view reports.',
        async () => {
          await test.step(
            '1. Select extension : Conslidated XSLX Report    and click on Download Reports button',
            async () => {
              const selected = await ewb.selectExtensionOption('Conslidated XSLX Report');
              expect(selected).toBe(true);
              const downloaded = await ewb.clickDownloadReportsButton();
              expect(downloaded).toBe(true);
            },
          );

          await test.step(
            '2. then view the Report has been downloaded. To refer the same reports clickView Reports',
            async () => {
              const snackbarText = await ewb.getReportDownloadedSnackbarText();
              expect(snackbarText).toContain(
                'Report has been downloaded. To refer the same reports click',
              );
            },
          );

          await test.step('3. Click on View Reports.', async () => {
            const clicked = await ewb.clickViewReports();
            expect(clicked).toBe(true);
          });
        },
      );

      await test.step('15. click on title="View Download Reports"', async () => {
        const clicked = await ewb.clickViewDownloadReports();
        expect(clicked).toBe(true);
      });

      await test.step(
        '16. Click on link Reports, then download all the reports available in the dashboard.',
        async () => {
          await test.step(
            '2. Click on reports for element <span title="Reports">Reports</span>',
            async () => {
              const clicked = await ewb.clickReportsMenuLink();
              expect(clicked).toBe(true);
            },
          );

          await test.step(
            '3. Download one by one all available cloud_download',
            async () => {
              const downloaded = await ewb.downloadAllCloudReports();
              expect(downloaded).toBe(true);
            },
          );
        },
      );
    },
  );

  test(
    'TC-EWB-07: Click on Run Workflow from All Processes',
    { tag: '@regression' },
    async ({ page }) => {
      test.setTimeout(240_000);
      await allure.story('Click on Run Workflow from All Processes');
      const ewb = new OutwardEWayBills(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Inject randomized Column Document No: into test data >> EWB_QA Input file', async () => {
        const generatedDocNo = writeData(
          'Document No',
          EWB_DATA.eWaybillTestData,
        );
        expect(generatedDocNo).toMatch(/^Inv[A-Za-z0-9]{10}$/);
      });

      await test.step('4. Click on the New Process button and select File Upload', async () => {
        const dialogOpened = await ewb.openFileUploadDialog();
        expect(dialogOpened).toBe(true);
      });

      await test.step('5. In the Select Transformation field, search for and select E-waybill-Inbound-1.03', async () => {
        const transformationSelected = await ewb.selectTransformation(
          EWB_DATA.transformationName,
        );
        expect(transformationSelected).toBe(true);
      });

      await test.step('6. Click on the Add File button and upload Excel test data EWB_QA Input file', async () => {
        const fileUploaded = await ewb.uploadPayloadFile(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileUploaded).toBe(true);
      });

      await test.step('7. Verify that the uploaded file is displayed successfully', async () => {
        const fileDisplayed = await ewb.verifyUploadedFileDisplayed(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileDisplayed).toBe(true);
      });

      await test.step('8. Click on the Initiate Transaction button', async () => {
        const clicked = await ewb.clickInitiateTransaction();
        expect(clicked).toBe(true);
      });

      await test.step('9. Verify that the transformation process is initiated successfully', async () => {
        const processInitiated = await ewb.verifyTransformationInitiated();
        expect(processInitiated).toBe(true);
      });

      await test.step(
        '10. Select all the page 1  checkbox\'s for element <input _ngcontent-ng-c4076932579="" type="checkbox" class="proc-checkbox ng-valid ng-dirty ng-touched" jf-ext-cache-id="51">',
        async () => {
          const selected = await ewb.selectAllPage1Checkboxes();
          expect(selected).toBe(true);
        },
      );

      await test.step('11. Navigate to Run Workflow action', async () => {
        const navigated = await ewb.navigateToRunWorkflow();
        expect(navigated).toBe(true);
      });

      await test.step(
        '12. Select the workflow Action for element',
        async () => {
          await test.step(
            '1. click on Workflow Action for element <mat-select title="Workflow Action"> and select Generate',
            async () => {
              const selected = await ewb.selectBulkWorkflowAction('Generate');
              expect(selected).toBe(true);
            },
          );

          await test.step(
            '2. click on Submit button for element <span class="button-text">Submit</span>',
            async () => {
              const submitted = await ewb.clickBulkWorkflowSubmit();
              expect(submitted).toBe(true);
            },
          );

          await test.step(
            '3. Expected message on "Generate workflow has been executed"',
            async () => {
              const verified = await ewb.verifyBulkWorkflowExecutedMessage(
                'Generate workflow has been executed',
              );
              expect(verified).toBe(true);
            },
          );
        },
      );
    },
  );

  test(
    'TC-EWB-08: Click on Download (Selected) from All Processes',
    { tag: '@regression' },
    async ({ page }) => {
      test.setTimeout(240_000);
      await allure.story('Click on Download (Selected) from All Processes');
      const ewb = new OutwardEWayBills(page);

      let generatedDocNo = '';

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open Outward E-Way Bills app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          EWB_DATA.appName,
          EWB_DATA.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Inject randomized Column Document No: into test data >> EWB_QA Input file', async () => {
        generatedDocNo = writeData(
          'Document No',
          EWB_DATA.eWaybillTestData,
        );
        expect(generatedDocNo).toMatch(/^Inv[A-Za-z0-9]{10}$/);
      });

      await test.step('4. Click on the New Process button and select File Upload', async () => {
        const dialogOpened = await ewb.openFileUploadDialog();
        expect(dialogOpened).toBe(true);
      });

      await test.step('5. In the Select Transformation field, search for and select E-waybill-Inbound-1.03', async () => {
        const transformationSelected = await ewb.selectTransformation(
          EWB_DATA.transformationName,
        );
        expect(transformationSelected).toBe(true);
      });

      await test.step('6. Click on the Add File button and upload Excel test data EWB_QA Input file', async () => {
        const fileUploaded = await ewb.uploadPayloadFile(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileUploaded).toBe(true);
      });

      await test.step('7. Verify that the uploaded file is displayed successfully', async () => {
        const fileDisplayed = await ewb.verifyUploadedFileDisplayed(
          EWB_DATA.eWaybillTestData,
        );
        expect(fileDisplayed).toBe(true);
      });

      await test.step('8. Click on the Initiate Transaction button', async () => {
        const clicked = await ewb.clickInitiateTransaction();
        expect(clicked).toBe(true);
      });

      await test.step('9. Verify that the transformation process is initiated successfully', async () => {
        const processInitiated = await ewb.verifyTransformationInitiated();
        expect(processInitiated).toBe(true);
      });

      await test.step('10. Click on Reports for element <span _ngcontent-ng-c3245343256="" class="reportsText">Reports</span>', async () => {
        const clicked = await ewb.clickReportsText();
        expect(clicked).toBe(true);
      });

      await test.step('11. Search the Detailed Report(PDF) for element <input _ngcontent-ng-c3245343256="" type="text" placeholder="Search Here..." class="ng-valid ng-dirty ng-touched">', async () => {
        const searched = await ewb.searchDetailedReportInReportsMenu('Detailed Report(PDF)');
        expect(searched).toBe(true);
      });

      await test.step('12. Click on Re-generate Detailed Report(PDF) icon for element <span _ngcontent-ng-c3245343256="" stop-propagation="" class="material-icons chain-action ng-star-inserted" title="Re-generate Detailed Report(PDF)"> autorenew </span>', async () => {
        const clicked = await ewb.clickRegenerateDetailedReport('Re-generate Detailed Report(PDF)');
        expect(clicked).toBe(true);
      });

      await test.step('13. Snackbar message on Expected Generate request for Report \'e-wayBill-New\' is accepted', async () => {
        const verified = await ewb.verifyGenerateReportRequestAcceptedMessage(
          "Generate request for Report 'e-wayBill-New' is accepted",
        );
        expect(verified).toBe(true);
      });

      await test.step('14. Click on Download icon <span _ngcontent-ng-c3245343256="" class="material-icons trans-action" title="Download InvU3ZeEN2LoJ-detailed.pdf"> download </span>', async () => {
        const downloaded = await ewb.downloadDetailedReportPdf(generatedDocNo);
        expect(downloaded).toBe(true);
      });

      await test.step('15. Select the row panel checkbox for element <input _ngcontent-ng-c4076932579="" type="checkbox" class="proc-checkbox ng-valid ng-dirty ng-touched">', async () => {
        const selected = await ewb.selectRowPanelCheckbox();
        expect(selected).toBe(true);
      });

      await test.step('16. Navigate to Download (Selected) action for element', async () => {
        const navigated = await ewb.navigateToDownloadSelected();
        expect(navigated).toBe(true);
      });

      await test.step('17. Click on Select Transformation and search Detailed Report(PDF)', async () => {
        const searched = await ewb.searchTransformationInDownloadSelected('Detailed Report(PDF)');
        expect(searched).toBe(true);
      });

      await test.step('18. Select the check box for element <mat-pseudo-checkbox aria-hidden="true" class="mat-pseudo-checkbox mat-mdc-option-pseudo-checkbox mat-pseudo-checkbox-full mat-pseudo-checkbox-checked"></mat-pseudo-checkbox>', async () => {
        const selected = await ewb.selectTransformationOptionCheckbox('Detailed Report(PDF)');
        expect(selected).toBe(true);
      });

      await test.step('19. click on Initiate for element <span _ngcontent-ng-c593200246="" class="button-text">Initiate</span>', async () => {
        const clicked = await ewb.clickInitiateBulkDownload();
        expect(clicked).toBe(true);
      });

      await test.step('20. Expected message on snackbar Bulk reports download request complete', async () => {
        const verified = await ewb.verifyBulkReportsDownloadCompleteMessage(
          'Bulk reports download request complete',
        );
        expect(verified).toBe(true);
      });
    },
  );
});
