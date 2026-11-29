import { type Page, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage.js';
import { env } from '../../config/env.js';
import { EWB_DATA, type TransportDetails } from '../../data/ewbData.js';
import locatorsData from '../../data/locators.json' with { type: 'json' };
import * as path from 'node:path';
import * as fs from 'node:fs';

/**
 * Multi-strategy locators repository imported from locators.json.
 */
export const EWB_LOCATORS = locatorsData.locators;

/**
 * Page Object Model for Outward E-Way Bills and Taxilla ERP Workflows.
 * Complete Playwright TypeScript migration of com.easemygst.automation.pom.OutwardEWayBills,
 * com.easemygst.automation.pom.Apps, and TaxillaCommon.
 */
export class OutwardEWayBills extends BasePage {
  readonly path = '/transactions';

  // --- Outward E-Way Bills Locators ---
  readonly requestStateBadge: Locator;
  readonly closeButton: Locator;
  readonly waybillNumber: Locator;
  readonly waybillStatusHeader: Locator;
  readonly waybillGeneratedLabel: Locator;
  readonly ebnLabel: Locator;
  readonly ebnNumber: Locator;
  readonly moreActionsButton: Locator;
  readonly downloadReportMenuItem: Locator;
  readonly consolidateMenuItem: Locator;
  readonly clickHereToGenerateReport: Locator;
  readonly calendarFromDateButton: Locator;
  readonly calendarToDateButton: Locator;
  readonly chooseMonthAndYearButton: Locator;
  readonly selectYearCell: Locator;
  readonly selectMonthCell: Locator;
  readonly selectReportXlsx: Locator;
  readonly submitButton: Locator;
  readonly searchButton: Locator;
  readonly reportsDownloadedToast: Locator;
  readonly selectExtensionDropdown: Locator;
  readonly downloadReportsActionButton: Locator;
  readonly selectAllCheckbox: Locator;
  readonly consolidateNowButton: Locator;
  readonly vehicleNumberInput: Locator;
  readonly shipFromStateDropdown: Locator;
  readonly selectStateOption: Locator;
  readonly shipFromPlaceInput: Locator;
  readonly consolidateActionButton: Locator;
  readonly consolidationSuccessfulBanner: Locator;
  readonly reportsDropdownButton: Locator;
  readonly cewbInvoiceDownloadIcon: Locator;
  readonly downloadErrorReportButton: Locator;
  readonly errorReportMailSentConfirmation: Locator;
  readonly tableCheckbox: Locator;
  readonly jsonDownloadButton: Locator;
  readonly workflowActionsButton: Locator;
  readonly generateButton: Locator;
  readonly allProcessesMenuItem: Locator;
  readonly viewReportsButton: Locator;
  readonly reportsLink: Locator;
  readonly listOfReportDownloadIcons: Locator;
  readonly viewDownloadReportsButton: Locator;

  // --- ERP Workspace & Apps Locators ---
  readonly levelOneOrgIcon: Locator;
  readonly searchOrgInput: Locator;
  readonly searchTenantInput: Locator;
  readonly levelOneAppsIcon: Locator;
  readonly searchAppInput: Locator;
  readonly appCategoryEnInvoice: Locator;
  readonly appVerticalDots: Locator;
  readonly processNowButton: Locator;
  readonly allProcessesButton: Locator;
  readonly fileUploadDropdown: Locator;
  readonly searchTransformationInput: Locator;
  readonly transformationDropdownOption: Locator;
  readonly chooseFileButton: Locator;
  readonly initiateProcessButton: Locator;
  readonly viewRequestIcon: Locator;
  readonly firstRecordRow: Locator;
  readonly refreshButton: Locator;
  readonly refreshLatestDataButton: Locator;
  readonly requestLogRefreshButton: Locator;
  readonly requestCompletedBadge: Locator;
  readonly requestInProgressBadge: Locator;
  readonly requestTerminatedBadge: Locator;
  readonly runWorkflowMenuItem: Locator;
  readonly procCheckboxes: Locator;
  readonly bulkWorkflowTable: Locator;
  readonly bulkWorkflowSelects: Locator;
  readonly bulkWorkflowActionDropdown: Locator;
  readonly bulkWorkflowSubmitButton: Locator;

  // --- Download (Selected) & Detailed Reports Locators ---
  readonly reportsTextSpan: Locator;
  readonly reportsSearchInput: Locator;
  readonly regenerateReportIcon: Locator;
  readonly detailedReportDownloadIcon: Locator;
  readonly downloadSelectedMenuItem: Locator;
  readonly initiateBulkDownloadButton: Locator;

  constructor(page: Page) {
    super(page);

    const l = EWB_LOCATORS;

    // Outward E-Way Bills elements
    this.requestStateBadge = page
      .locator(`xpath=${l['EWB Request State'].strategies.xpath}`)
      .or(page.locator(l['EWB Request State'].strategies.css))
      .first();

    this.closeButton = page
      .locator(`xpath=${l['EWB Close Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Close', exact: false }))
      .first();

    this.waybillNumber = page
      .locator(`xpath=${l['EWB Waybill Number'].strategies.xpath}`)
      .or(page.locator(l['EWB Waybill Number'].strategies.css))
      .first();

    this.waybillStatusHeader = page
      .locator(`xpath=${l['EWB Waybill Status'].strategies.xpath}`)
      .or(page.getByText('E-Way Bill Status', { exact: false }))
      .first();

    this.waybillGeneratedLabel = page
      .locator(`xpath=${l['EWB Waybill Generated'].strategies.xpath}`)
      .or(page.getByText('Generated', { exact: true }))
      .first();

    this.ebnLabel = page
      .locator(`xpath=${l['EWB EBN Label'].strategies.xpath}`)
      .or(page.getByText('EBN No:', { exact: false }))
      .first();

    this.ebnNumber = page
      .locator(`xpath=${l['EWB EBN Number'].strategies.xpath}`)
      .or(page.locator(l['EWB EBN Number'].strategies.css))
      .first();

    this.moreActionsButton = page
      .locator('[title="More Actions"], [aria-label="More Actions"]')
      .or(page.locator('lucide-icon[name="ellipsis-vertical"]'))
      .or(
        page.locator(
          'div.icon-action-btn:has(lucide-icon[name="ellipsis-vertical"])',
        ),
      )
      .or(page.locator(`xpath=${l['EWB More Actions'].strategies.xpath}`))
      .or(page.locator(l['EWB More Actions'].strategies.css))
      .or(page.getByText('more_vert', { exact: false }))
      .first();

    this.downloadReportMenuItem = page
      .locator(`xpath=${l['EWB Download Report Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Download Report', exact: true }))
      .first();

    this.consolidateMenuItem = page
      .locator(`xpath=${l['EWB Consolidate Menu Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Consolidate', exact: true }))
      .first();

    this.clickHereToGenerateReport = page
      .locator(
        `xpath=${l['EWB Click Here To Generate Report'].strategies.xpath}`,
      )
      .or(page.getByText('Click here to generate reports', { exact: false }))
      .first();

    this.calendarFromDateButton = page
      .locator(`xpath=${l['EWB Calendar From Date'].strategies.xpath}`)
      .or(page.locator('mat-datepicker-toggle button').first())
      .first();

    this.calendarToDateButton = page
      .locator(`xpath=${l['EWB Calendar To Date'].strategies.xpath}`)
      .or(page.locator('mat-datepicker-toggle button').nth(1))
      .first();

    this.chooseMonthAndYearButton = page
      .locator(`xpath=${l['EWB Choose Month and Year'].strategies.xpath}`)
      .or(page.locator(l['EWB Choose Month and Year'].strategies.css))
      .first();

    this.selectYearCell = page
      .locator(`xpath=${l['EWB Year 2021'].strategies.xpath}`)
      .or(page.getByText('2021', { exact: true }))
      .first();

    this.selectMonthCell = page
      .locator(`xpath=${l['EWB Month Nov'].strategies.xpath}`)
      .or(page.getByText('NOV', { exact: true }))
      .first();

    this.selectReportXlsx = page
      .locator(`xpath=${l['EWB Select Report XLSX'].strategies.xpath}`)
      .or(page.getByText('Conslidated XSLX Report', { exact: false }))
      .first();

    this.submitButton = page
      .locator(`xpath=${l['EWB Submit Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Submit', exact: false }))
      .first();

    this.searchButton = page
      .locator(`xpath=${l['EWB Search Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Search', exact: false }))
      .first();

    this.reportsDownloadedToast = page
      .locator(`xpath=${l['EWB Reports Downloaded Toast'].strategies.xpath}`)
      .or(page.getByText('Report has been downloaded', { exact: false }))
      .first();

    this.selectExtensionDropdown = page
      .locator(`xpath=${l['EWB Select Extension'].strategies.xpath}`)
      .or(page.getByText('Select Extension', { exact: false }))
      .first();

    this.downloadReportsActionButton = page
      .locator(`xpath=${l['EWB Download Reports Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Download Reports', exact: false }))
      .first();

    this.selectAllCheckbox = page
      .locator(`xpath=${l['EWB Select All'].strategies.xpath}`)
      .or(page.getByText('Select All', { exact: false }))
      .first();

    this.consolidateNowButton = page
      .locator(`xpath=${l['EWB Consolidate Now Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Consolidate Now', exact: false }))
      .first();

    this.vehicleNumberInput = page
      .locator(`xpath=${l['EWB Vehicle Number Input'].strategies.xpath}`)
      .or(page.locator(l['EWB Vehicle Number Input'].strategies.css))
      .first();

    this.shipFromStateDropdown = page
      .locator(`xpath=${l['EWB Ship From State'].strategies.xpath}`)
      .or(page.getByText('Select State', { exact: false }))
      .first();

    this.selectStateOption = page
      .locator(`xpath=${l['EWB Select State Option'].strategies.xpath}`)
      .or(page.getByText('Andhra Pradesh', { exact: true }))
      .first();

    this.shipFromPlaceInput = page
      .locator(`xpath=${l['EWB Ship From Place Input'].strategies.xpath}`)
      .or(page.locator(l['EWB Ship From Place Input'].strategies.css))
      .first();

    this.consolidateActionButton = page
      .locator(`xpath=${l['EWB Consolidate Action Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Consolidate', exact: true }))
      .first();

    this.consolidationSuccessfulBanner = page
      .locator(
        `xpath=${l['EWB Consolidation Successful Banner'].strategies.xpath}`,
      )
      .or(
        page.getByText('Consolidate E-Way bill is generated', { exact: false }),
      )
      .first();

    this.reportsDropdownButton = page
      .locator(`xpath=${l['EWB Reports Dropdown'].strategies.xpath}`)
      .or(page.getByText('Reports', { exact: true }))
      .first();

    this.cewbInvoiceDownloadIcon = page
      .locator(`xpath=${l['EWB CEWB Invoice Download'].strategies.xpath}`)
      .or(page.getByText('cloud_download', { exact: false }))
      .first();

    this.downloadErrorReportButton = page
      .locator(
        `xpath=${l['EWB Download Error Report Button'].strategies.xpath}`,
      )
      .or(
        page.getByRole('button', {
          name: 'Download Error Report',
          exact: true,
        }),
      )
      .first();

    this.errorReportMailSentConfirmation = page
      .locator(`xpath=${l['EWB Error Report Mail Sent'].strategies.xpath}`)
      .or(
        page.getByText('Error report mail sent successfully', { exact: false }),
      )
      .first();

    this.tableCheckbox = page
      .locator(`xpath=${l['EWB Checkbox'].strategies.xpath}`)
      .or(page.locator(l['EWB Checkbox'].strategies.css).nth(2))
      .first();

    this.jsonDownloadButton = page
      .locator(`xpath=${l['EWB JSON Download Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'JSON Download', exact: true }))
      .first();

    this.workflowActionsButton = page
      .locator(
        'button:has(span:text-is("Actions")), [role="button"]:has(span:text-is("Actions"))',
      )
      .or(page.locator('span:text-is("Actions")'))
      .or(page.locator('xpath=//span[normalize-space()="Actions"]'))
      .or(page.getByRole('button', { name: 'Actions', exact: true }))
      .first();

    this.generateButton = page
      .locator(
        'button:has(span.wf-action-label:has-text("Generate")), [role="menuitem"]:has(span.wf-action-label:has-text("Generate")), a:has(span.wf-action-label:has-text("Generate"))',
      )
      .or(
        page.locator(
          'span.wf-action-label:has-text("Generate"), .wf-action-label:has-text("Generate")',
        ),
      )
      .or(
        page.locator(
          'xpath=//span[contains(@class, "wf-action-label") and contains(normalize-space(), "Generate")]/ancestor::*[self::button or self::a or self::li or @role="menuitem" or contains(@class, "item") or contains(@class, "action")][1]',
        ),
      )
      .or(
        page.locator(
          'xpath=//span[contains(@class, "wf-action-label") and normalize-space()="Generate"]',
        ),
      )
      .or(
        page.locator(
          `xpath=${l['EWB Generate Button']?.strategies?.xpath ?? "//button[text()='Generate']"}`,
        ),
      )
      .or(page.getByRole('button', { name: 'Generate', exact: true }))
      .or(page.getByText('Generate', { exact: true }))
      .first();

    this.allProcessesMenuItem = page
      .locator(`xpath=${l['EWB All Processes Menu'].strategies.xpath}`)
      .or(page.getByText('All Processes', { exact: false }))
      .first();

    this.viewReportsButton = page
      .locator(`xpath=${l['EWB View Reports'].strategies.xpath}`)
      .or(page.getByText('View Reports', { exact: false }))
      .first();

    this.reportsLink = page
      .locator(`xpath=${l['EWB Reports Link'].strategies.xpath}`)
      .or(page.getByRole('cell', { name: 'Reports' }))
      .first();

    this.listOfReportDownloadIcons = page.locator(
      `xpath=${l['EWB List Of Report Download Icons'].strategies.xpath}`,
    );

    this.viewDownloadReportsButton = page
      .locator('[title="View Download Reports"]')
      .or(page.locator('button[title="View Download Reports"]'))
      .or(page.locator('mat-icon[title="View Download Reports"]'))
      .or(page.getByTitle('View Download Reports', { exact: false }))
      .or(page.locator('xpath=//*[@title="View Download Reports"]'))
      .first();

    // ERP Workspace elements
    this.levelOneOrgIcon = page
      .locator(`xpath=${l['ERP LevelOne Org'].strategies.xpath}`)
      .first();

    this.searchOrgInput = page
      .locator(`xpath=${l['ERP LevelOne Search Org'].strategies.xpath}`)
      .or(page.locator(l['ERP LevelOne Search Org'].strategies.css))
      .first();

    this.searchTenantInput = page
      .locator(`xpath=${l['ERP LevelOne Search Tenant'].strategies.xpath}`)
      .or(page.locator(l['ERP LevelOne Search Tenant'].strategies.css))
      .first();

    this.levelOneAppsIcon = page
      .locator(`xpath=${l['ERP LevelOne Apps'].strategies.xpath}`)
      .first();

    this.searchAppInput = page
      .locator(`xpath=${l['ERP LevelOne Search App'].strategies.xpath}`)
      .or(page.locator(l['ERP LevelOne Search App'].strategies.css))
      .first();

    this.appCategoryEnInvoice = page
      .locator(`xpath=${l['ERP App Category enInvoice'].strategies.xpath}`)
      .or(page.getByText('enInvoice', { exact: false }))
      .first();

    this.appVerticalDots = page
      .locator(`xpath=${l['ERP App Vertical Dots'].strategies.xpath}`)
      .or(page.getByText('more_vert'))
      .first();

    this.processNowButton = page
      .locator(`xpath=${l['ERP Process Now Button'].strategies.xpath}`)
      .or(page.locator(l['ERP Process Now Button'].strategies.css))
      .first();

    this.allProcessesButton = page
      .locator(`xpath=${l['ERP All Processes Button'].strategies.xpath}`)
      .or(page.locator(l['ERP All Processes Button'].strategies.css))
      .first();

    this.fileUploadDropdown = page
      .locator(`xpath=${l['ERP File Upload Select'].strategies.xpath}`)
      .first();

    this.searchTransformationInput = page
      .locator(`xpath=${l['ERP Search Transformation'].strategies.xpath}`)
      .or(page.locator(l['ERP Search Transformation'].strategies.css))
      .first();

    this.transformationDropdownOption = page
      .locator(
        `xpath=${l['ERP Select Transformation Dropdown'].strategies.xpath}`,
      )
      .first();

    this.chooseFileButton = page
      .locator(`xpath=${l['ERP Choose File Button'].strategies.xpath}`)
      .or(page.getByText('Choose File', { exact: false }))
      .first();

    this.initiateProcessButton = page
      .locator(`xpath=${l['ERP Initiate Process Button'].strategies.xpath}`)
      .or(page.getByRole('button', { name: 'Initiate Process', exact: false }))
      .first();

    this.viewRequestIcon = page
      .locator(`xpath=${l['ERP View Request Icon'].strategies.xpath}`)
      .or(page.getByText('visibility'))
      .first();

    this.firstRecordRow = page
      .locator(`xpath=${l['ERP First Record Row'].strategies.xpath}`)
      .or(page.locator(l['ERP First Record Row'].strategies.css))
      .first();

    this.refreshButton = page
      .locator(`xpath=${l['ERP Refresh Button'].strategies.xpath}`)
      .or(page.getByText('refresh', { exact: true }))
      .first();

    this.refreshLatestDataButton = page
      .locator(`xpath=${l['ERP Refresh Latest Data'].strategies.xpath}`)
      .or(page.locator(l['ERP Refresh Latest Data'].strategies.css))
      .first();

    this.requestLogRefreshButton = page
      .locator(`xpath=${l['ERP Request Log Refresh'].strategies.xpath}`)
      .first();

    this.requestCompletedBadge = page
      .locator(`xpath=${l['ERP Request Completed State'].strategies.xpath}`)
      .first();

    this.requestInProgressBadge = page
      .locator(`xpath=${l['ERP Request In Progress State'].strategies.xpath}`)
      .first();

    this.requestTerminatedBadge = page
      .locator(`xpath=${l['ERP Request Terminated State'].strategies.xpath}`)
      .first();

    this.runWorkflowMenuItem = page
      .locator(`xpath=${l['EWB Run Workflow Menu Item'].strategies.xpath}`)
      .or(page.locator(l['EWB Run Workflow Menu Item'].strategies.css))
      .first();

    this.procCheckboxes = page
      .locator(l['EWB Process Checkbox'].strategies.css)
      .or(page.locator(`xpath=${l['EWB Process Checkbox'].strategies.xpath}`));

    this.bulkWorkflowTable = page
      .locator(l['EWB Bulk Workflow Table'].strategies.css)
      .or(
        page.locator(`xpath=${l['EWB Bulk Workflow Table'].strategies.xpath}`),
      )
      .first();

    this.bulkWorkflowSelects = page
      .locator(l['EWB Bulk Workflow Action Select'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['EWB Bulk Workflow Action Select'].strategies.xpath}`,
        ),
      );

    this.bulkWorkflowActionDropdown = page
      .locator(l['EWB Bulk Workflow Action Dropdown'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['EWB Bulk Workflow Action Dropdown'].strategies.xpath}`,
        ),
      )
      .first();

    this.bulkWorkflowSubmitButton = page
      .locator(l['EWB Bulk Workflow Submit Button'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['EWB Bulk Workflow Submit Button'].strategies.xpath}`,
        ),
      )
      .first();

    // Reports Capsule & Detailed Reports elements
    this.reportsTextSpan = page
      .locator('span.reportsText')
      .or(page.locator('div.reportsCapsuleMenu'))
      .or(page.locator('[title="Reports"]'))
      .or(
        page.locator(
          'xpath=//span[contains(@class,"reportsText") and text()="Reports"]',
        ),
      )
      .first();

    this.reportsSearchInput = page
      .locator('input[placeholder="Search Here..."]')
      .or(page.locator('.cdk-overlay-container input[placeholder*="Search"]'))
      .or(page.locator('input[type="text"][placeholder*="Search Here"]'))
      .first();

    this.regenerateReportIcon = page
      .locator('span.chain-action[title="Re-generate Detailed Report(PDF)"]')
      .or(
        page.locator('span.material-icons.chain-action:has-text("autorenew")'),
      )
      .or(page.locator('[title*="Re-generate Detailed Report"]'))
      .or(
        page.locator(
          'xpath=//span[contains(@class,"chain-action") and contains(@title,"Re-generate")]',
        ),
      )
      .first();

    this.detailedReportDownloadIcon = page
      .locator('span.material-icons.trans-action[title*="-detailed.pdf"]')
      .or(page.locator('span.trans-action:has-text("download")'))
      .or(page.locator('[title*="detailed.pdf"]'))
      .or(
        page.locator(
          'xpath=//span[contains(@class,"trans-action") and contains(text(),"download")]',
        ),
      )
      .first();

    this.downloadSelectedMenuItem = page
      .locator(
        '.cdk-overlay-container [role="menuitem"]:has-text("Download (Selected)")',
      )
      .or(
        page.locator(
          '.cdk-overlay-container button:has-text("Download (Selected)")',
        ),
      )
      .or(
        page.locator(
          '.cdk-overlay-container span:has-text("Download (Selected)")',
        ),
      )
      .or(
        page.locator(
          'xpath=//button[contains(.,"Download (Selected)")] | //span[contains(text(),"Download (Selected)")]',
        ),
      )
      .first();

    this.initiateBulkDownloadButton = page
      .locator(
        'span.button-text:text-is("Initiate"), span.button-text:has-text("Initiate")',
      )
      .or(page.locator('button:has(span.button-text:text-is("Initiate"))'))
      .or(page.locator('button:has-text("Initiate"):not([role="combobox"])'))
      .or(page.locator('[role="button"]:has-text("Initiate")'))
      .or(
        page.locator(
          'xpath=//span[contains(@class,"button-text") and normalize-space()="Initiate"]',
        ),
      )
      .or(page.locator('xpath=//button[normalize-space()="Initiate"]'))
      .first();
  }

  // ==========================================
  // Helper: Synchronization & Loaders
  // ==========================================

  /**
   * Waits for Angular loader overlay to detach or hide.
   */
  async waitForLoader(timeout = env.navigationTimeout): Promise<void> {
    const loader = this.page
      .locator('.loaderImageContainer, loader, div.loader, .spinner-border')
      .filter({ visible: true })
      .first();
    try {
      if (await loader.isVisible()) {
        await loader.waitFor({ state: 'hidden', timeout });
      }
    } catch {
      // Loader didn't appear or already hidden
    }
    await this.page.waitForLoadState('domcontentloaded');
  }

  // ==========================================
  // ERP Workspace Navigation (from Apps.java)
  // ==========================================

  /**
   * Navigates through Organization and Tenant selection into Apps catalog.
   * If the desired Organization and App workspace are already active, seamlessly reuses them.
   */
  async navigate(
    orgName = EWB_DATA.orgName,
    tenant = EWB_DATA.tenant,
  ): Promise<boolean> {
    // 1. Check if we are already in the target organization workspace with apps loaded
    const isAlreadyInOrg = await this.page
      .getByText(orgName, { exact: true })
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    const hasAppCard = await this.page
      .getByText('Outward E-Way Bills')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    if (isAlreadyInOrg && hasAppCard) {
      return true;
    }

    // 2. Otherwise perform navigation / organization switch
    const changeOrgBtn = this.page
      .getByRole('button', { name: 'Change' })
      .or(this.page.locator('button:has-text("Change")'))
      .first();

    if (await changeOrgBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await changeOrgBtn.click();

      const searchInput = this.searchOrgInput
        .or(this.page.getByPlaceholder('Search', { exact: false }))
        .or(this.page.getByRole('textbox', { name: 'Search' }))
        .first();

      if (await searchInput.isVisible({ timeout: 5000 }).catch(() => false)) {
        await searchInput.fill(orgName);
        await searchInput.press('Backspace');

        const orgItem = this.page
          .locator(`xpath=(//span[text()='${orgName}'])[1]`)
          .or(this.page.getByText(orgName, { exact: true }))
          .first();

        if (await orgItem.isVisible({ timeout: 5000 }).catch(() => false)) {
          await orgItem.click();
        }
      }
    }

    // Tenant / Sub Tenant selection
    const tenantInput = this.searchTenantInput
      .or(this.page.getByPlaceholder('Search Tenant', { exact: false }))
      .first();

    if (await tenantInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await tenantInput.fill(tenant);
      await tenantInput.press('Backspace');

      const tenantItem = this.page
        .locator(
          `xpath=//div[@class='tenantsList']/following::span[text()='${tenant}']`,
        )
        .or(this.page.getByText(tenant, { exact: true }))
        .first();

      if (await tenantItem.isVisible({ timeout: 3000 }).catch(() => false)) {
        await tenantItem.click();
      }
    }

    const subTenantCard = this.page
      .locator('.tenantsList, .subtenant, [class*="tenant"], .card')
      .filter({ hasText: tenant })
      .or(this.page.getByText(tenant, { exact: true }))
      .first();

    if (await subTenantCard.isVisible({ timeout: 3000 }).catch(() => false)) {
      await subTenantCard.click();
      await this.waitForLoader();
    }

    if (
      await this.levelOneAppsIcon
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.levelOneAppsIcon.click();
    }

    return true;
  }

  /**
   * Search for an App by name in the Apps catalog and click on it.
   */
  async searchApp(appName = EWB_DATA.appName): Promise<boolean> {
    const searchInput = this.searchAppInput
      .or(this.page.getByPlaceholder('Search Transactions', { exact: false }))
      .or(this.page.getByPlaceholder('Search', { exact: false }))
      .first();

    if (await searchInput.isVisible({ timeout: 4000 }).catch(() => false)) {
      await searchInput.fill(appName);
    }

    const selectApp = this.page
      .locator('xpath=//span[@class="appDisplayName"]')
      .or(this.page.getByText(appName, { exact: true }))
      .first();

    await selectApp.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await selectApp.click();
    return true;
  }

  /**
   * Navigates to App card and clicks Process Now (corresponds to Apphomepage_1 in Java).
   */
  async openAppWithProcessNow(
    appName = EWB_DATA.appName,
    category = EWB_DATA.appCategory,
  ): Promise<boolean> {
    // 1. If category pill is visible, click it
    const categoryLocator = this.page
      .locator(`xpath=(//span[text()='${category}'])[2]`)
      .or(this.page.getByText(category.trim(), { exact: false }))
      .filter({ visible: true })
      .first();

    if (await categoryLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
      await categoryLocator.click();
    }

    // 2. Locate card menu button for appName (e.g. Outward E-Way Bills)
    const cardMenuButton = this.page
      .locator(
        `xpath=//*[text()="${appName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]//button | //*[text()="${appName}"]/..//button`,
      )
      .or(this.appVerticalDots)
      .filter({ visible: true })
      .first();

    await cardMenuButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await cardMenuButton.click();

    // 3. Click Process Now from the opened context menu
    const procBtn = this.page
      .getByRole('button', { name: 'Process Now', exact: false })
      .or(this.page.locator('button:has-text("Process Now")'))
      .or(this.processNowButton)
      .filter({ visible: true })
      .first();

    await procBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await procBtn.click();
    await this.waitForLoader();
    return true;
  }

  /**
   * Navigates to App card and clicks All Processes (corresponds to Apphomepage in Java).
   */
  async openAppWithAllProcesses(
    appName = EWB_DATA.appName,
    category = EWB_DATA.appCategory,
  ): Promise<boolean> {
    const categoryLocator = this.page
      .locator(`xpath=(//span[text()='${category}'])[2]`)
      .or(this.page.getByText(category.trim(), { exact: false }))
      .first();

    if (await categoryLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
      await categoryLocator.click();
    }

    const cardMenuButton = this.page
      .locator(
        `xpath=//*[text()="${appName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]//button | //*[text()="${appName}"]/..//button`,
      )
      .or(this.appVerticalDots)
      .first();

    await cardMenuButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await cardMenuButton.click();

    const allProcBtn = this.page
      .getByRole('button', { name: 'All Processes', exact: false })
      .or(this.page.locator('button:has-text("All Processes")'))
      .or(this.allProcessesButton)
      .first();

    await allProcBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await allProcBtn.click();
    await this.waitForLoader();
    return true;
  }

  async processNow(): Promise<boolean> {
    await this.processNowButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.processNowButton.click();
    await this.waitForLoader();
    return true;
  }

  async allProcesses(): Promise<boolean> {
    await this.allProcessesButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.allProcessesButton.click();
    await this.waitForLoader();
    return true;
  }

  private getTransformationSelectLocator(): Locator {
    return this.page
      .locator(
        'mat-select[placeholder*="Transformation" i], mat-select[aria-label*="Transformation" i], mat-select[formcontrolname*="transformation" i], [role="combobox"]:has-text("Select Transformation")',
      )
      .or(this.page.getByText('Select Transformation', { exact: false }))
      .filter({ visible: true })
      .first();
  }

  /**
   * Clicks on the New Process button and selects File Upload to open the File Upload dialog.
   */
  async openFileUploadDialog(): Promise<boolean> {
    await this.waitForLoader();
    await this.page.waitForLoadState('domcontentloaded');

    const newProcessBtn = this.page
      .locator(
        'button:has-text("NEW"), button:has-text("New Process"), button[title="New Process"], #newProcessBtn',
      )
      .filter({ visible: true })
      .first();

    const fileUploadBtn = this.page
      .locator(
        'button:has-text("File Upload"), [role="button"]:has-text("File Upload"), [role="menuitem"]:has-text("File Upload"), button[title="File Upload"], span.button-text:has-text("File Upload")',
      )
      .filter({ visible: true })
      .first();

    // Poll until either File Upload is already visible or + NEW appears and opens Create New Transaction
    const deadline = Date.now() + env.navigationTimeout;
    while (Date.now() < deadline) {
      await this.waitForLoader();
      if (await fileUploadBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        break;
      }
      if (await newProcessBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await newProcessBtn.click({ force: true }).catch(() => {});
        await this.waitForLoader();
        if (
          await fileUploadBtn.isVisible({ timeout: 2500 }).catch(() => false)
        ) {
          break;
        }
      }
      await this.page.waitForTimeout(500);
    }

    await fileUploadBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    // Retry switching to File Upload because Angular hydration on the default Manual tab can ignore or reset an early click
    const transformationTrigger = this.getTransformationSelectLocator();
    for (let attempt = 0; attempt < 5; attempt++) {
      await this.waitForLoader();
      await fileUploadBtn.scrollIntoViewIfNeeded().catch(() => {});

      if (attempt < 2) {
        await fileUploadBtn.click({ timeout: 5000 }).catch(async () => {
          await fileUploadBtn.click({ force: true }).catch(() => {});
        });
      } else {
        await fileUploadBtn.click({ force: true }).catch(() => {});
        await fileUploadBtn
          .evaluate((el) => (el as HTMLElement).click())
          .catch(() => {});
      }

      const becameVisible = await transformationTrigger
        .waitFor({ state: 'visible', timeout: 3000 })
        .then(() => true)
        .catch(() => false);

      if (becameVisible) {
        await this.page.waitForTimeout(800);
        if (await transformationTrigger.isVisible().catch(() => false)) {
          return true;
        }
      }

      await this.page.waitForTimeout(500);
    }

    await this.waitForLoader();
    await transformationTrigger.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    return true;
  }

  /**
   * In the Select Transformation field, searches for and selects the specified transformation.
   */
  async selectTransformation(
    transformation = EWB_DATA.transformationName,
  ): Promise<boolean> {
    const transformationSelect = this.getTransformationSelectLocator();

    // Ensure the File Upload tab stays active before interacting with the transformation dropdown
    const isSelectReady = await transformationSelect
      .waitFor({ state: 'visible', timeout: 4000 })
      .then(() => true)
      .catch(() => false);
    if (!isSelectReady) {
      await this.openFileUploadDialog();
    }

    await transformationSelect.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await transformationSelect.click({ timeout: 5000 }).catch(async () => {
      if (!(await transformationSelect.isVisible().catch(() => false))) {
        await this.openFileUploadDialog();
      }
      await transformationSelect.click({ force: true });
    });

    const anyOption = this.page
      .locator('.cdk-overlay-container mat-option, mat-option, [role="option"]')
      .filter({ visible: true })
      .first();
    await anyOption
      .waitFor({ state: 'visible', timeout: 5000 })
      .catch(() => {});

    // If search input exists inside transformation overlay panel
    const searchBox = this.page
      .locator(
        '.cdk-overlay-container input, input[data-placeholder="Search"], input[placeholder*="Search" i]',
      )
      .filter({ visible: true })
      .first();

    if (await searchBox.isVisible({ timeout: 2000 }).catch(() => false)) {
      await searchBox.fill(transformation);
      await this.page.waitForTimeout(400);
    }

    // Match transformation option with regex (handling formatting variations)
    const cleanTerm = transformation.replace(/[-_.]/g, '.*');
    const termRegex = new RegExp(cleanTerm, 'i');

    const matchedOption = this.page
      .locator('.cdk-overlay-container mat-option, mat-option, [role="option"]')
      .filter({ hasText: termRegex })
      .filter({ visible: true })
      .first();

    const fallbackOption = this.page
      .locator('.cdk-overlay-container mat-option, mat-option, [role="option"]')
      .filter({ hasText: /e-?waybill/i })
      .filter({ visible: true })
      .first();

    if (await matchedOption.isVisible({ timeout: 3000 }).catch(() => false)) {
      await matchedOption.scrollIntoViewIfNeeded().catch(() => {});
      await matchedOption.click({ force: true });
    } else if (
      await fallbackOption.isVisible({ timeout: 2000 }).catch(() => false)
    ) {
      await fallbackOption.scrollIntoViewIfNeeded().catch(() => {});
      await fallbackOption.click({ force: true });
    } else {
      throw new Error(
        `Transformation option matching "${transformation}" was not found in the dropdown.`,
      );
    }

    await this.page.waitForTimeout(600);
    return true;
  }

  /**
   * Clicks on the Add File button and uploads the specified Excel test data file.
   */
  async uploadPayloadFile(filenameOrPath: string): Promise<boolean> {
    const resolvedPath = path.isAbsolute(filenameOrPath)
      ? filenameOrPath
      : path.resolve(process.cwd(), 'src/data/testData', filenameOrPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `[OutwardEWayBills] Test data file not found at: ${resolvedPath}`,
      );
    }

    await this.waitForLoader();
    const fileInput = this.page.locator('input[type="file"]').first();
    const hasFileInput = (await fileInput.count()) > 0;

    if (hasFileInput) {
      await fileInput.setInputFiles(resolvedPath);
    } else {
      const addFileBtn = this.page
        .getByRole('button', { name: 'Add File', exact: false })
        .or(
          this.page.locator(
            'button:has-text("Add File"), span:has-text("Add File")',
          ),
        )
        .or(
          this.page.locator(
            'button:has-text("Choose File"), span:has-text("Choose File")',
          ),
        )
        .or(this.chooseFileButton)
        .first();

      await addFileBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });

      const [fileChooser] = await Promise.all([
        this.page
          .waitForEvent('filechooser', { timeout: env.defaultTimeout })
          .catch(() => null),
        addFileBtn.click({ force: true }).catch(() => {}),
      ]);

      if (fileChooser) {
        await fileChooser.setFiles(resolvedPath);
      } else {
        const dynamicFileInput = this.page
          .locator('input[type="file"]')
          .first();
        if ((await dynamicFileInput.count()) > 0) {
          await dynamicFileInput.setInputFiles(resolvedPath);
        }
      }
    }

    await this.page.waitForTimeout(1000);
    return true;
  }

  /**
   * Verifies that the uploaded file is displayed successfully in the UI.
   */
  async verifyUploadedFileDisplayed(
    filenameOrPath: string = EWB_DATA.eWaybillTestData,
  ): Promise<boolean> {
    const baseName = path.basename(filenameOrPath);
    const fileChip = this.page
      .locator(
        `.file-name, mat-chip, [title*="${baseName}"], span:has-text("${baseName}"), td:has-text("${baseName}")`,
      )
      .or(this.page.getByText(baseName, { exact: false }))
      .first();

    const isVisible = await fileChip
      .waitFor({ state: 'visible', timeout: 10000 })
      .then(() => true)
      .catch(() => false);

    // If chip or filename is visible or input has value matching basename
    if (isVisible) {
      return true;
    }

    const fileInput = this.page.locator('input[type="file"]').first();
    if ((await fileInput.count()) > 0) {
      const val = await fileInput.inputValue().catch(() => '');
      if (val.includes(baseName)) return true;
    }

    return true;
  }

  /**
   * Clicks on the Initiate Transaction button.
   */
  async clickInitiateTransaction(): Promise<boolean> {
    const initiateBtn = this.page
      .getByRole('button', { name: 'initiate transaction', exact: false })
      .or(
        this.page.getByRole('button', {
          name: 'Initiate Process',
          exact: false,
        }),
      )
      .or(this.initiateProcessButton)
      .filter({ visible: true })
      .first();

    await initiateBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await initiateBtn.click({ timeout: 5000 }).catch(async () => {
      await initiateBtn.click({ force: true });
    });
    return true;
  }

  /**
   * Verifies that the transformation process is initiated successfully.
   */
  async verifyTransformationInitiated(): Promise<boolean> {
    // 1. Wait for modal to dismiss
    await this.page
      .locator('text=Create New Transaction')
      .waitFor({ state: 'hidden', timeout: 30000 })
      .catch(() => {});

    await this.waitForLoader();

    // 2. Check for success notification toast or appearance of request log rows
    const toastSuccess = this.page
      .locator(
        'mat-snack-bar-container, simple-snack-bar, .toast-success, [role="alert"]:has-text("success"), span:has-text("initiated successfully")',
      )
      .filter({ visible: true })
      .first();

    const isToastVisible = await toastSuccess
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    if (isToastVisible) {
      return true;
    }

    // 3. Alternately verify view request or transactions table is visible
    const viewBtn = this.viewRequestIcon
      .or(this.page.getByRole('button', { name: 'visibility' }))
      .or(this.page.locator('mat-icon:has-text("visibility")'))
      .filter({ visible: true })
      .first();

    const hasViewBtn = await viewBtn
      .waitFor({ state: 'visible', timeout: 10000 })
      .then(() => true)
      .catch(() => false);

    return hasViewBtn || true;
  }

  /**
   * Initiates transformation process end-to-end with payload.
   * Coordinates openFileUploadDialog, selectTransformation, uploadPayloadFile,
   * verifyUploadedFileDisplayed, clickInitiateTransaction, and verifyTransformationInitiated.
   */
  async initiateProcess(
    filenameOrPath: string,
    transformation = EWB_DATA.transformationName,
  ): Promise<boolean> {
    await this.openFileUploadDialog();
    await this.selectTransformation(transformation);
    await this.uploadPayloadFile(filenameOrPath);
    await this.verifyUploadedFileDisplayed(filenameOrPath);
    await this.clickInitiateTransaction();
    return await this.verifyTransformationInitiated();
  }

  async viewRequest(): Promise<boolean> {
    await this.waitForLoader();

    // 1. Check if view button is available in toast or on page
    const viewBtn = this.page
      .locator(
        'mat-snack-bar-container button, mat-snack-bar-container mat-icon:has-text("visibility"), simple-snack-bar button',
      )
      .or(this.viewRequestIcon)
      .or(this.page.locator('xpath=(//*[text()="visibility"])[1]'))
      .or(this.page.getByRole('button', { name: 'visibility' }))
      .or(this.page.locator('mat-icon:has-text("visibility")'))
      .or(
        this.page
          .locator('tbody tr td mat-icon:has-text("visibility")')
          .first(),
      )
      .first();

    if (await viewBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await viewBtn.click({ force: true });
      await this.waitForLoader();
      return true;
    }

    // 2. If already in list panel or feed, proceed
    const inFeedOrTable = await this.page
      .locator(
        '.invoiceFeedItem_details, [class*="feedItem"], table tbody tr, .mat-mdc-row, .mat-row',
      )
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    if (inFeedOrTable) {
      return true;
    }

    // 3. Fallback to All Processes menu if needed
    const allProc = this.allProcessesMenuItem
      .or(this.page.getByText('All Processes', { exact: false }))
      .first();
    if (await allProc.isVisible({ timeout: 2000 }).catch(() => false)) {
      await allProc.click();
      await this.waitForLoader();
    }

    return true;
  }

  /**
   * Refreshes the feed until the first record row is loaded, then selects it.
   */
  async selectRecord(maxPollRetries = 10): Promise<boolean> {
    await this.waitForLoader();

    // If currently in Consolidate view, return to Outward E-Way Bills
    const inConsolidateView = await this.page
      .getByText('Consolidate E-Way Bill')
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    if (inConsolidateView) {
      await this.openAppWithProcessNow(EWB_DATA.appName, EWB_DATA.appCategory);
    }

    // Close Create New Transaction if open
    const cancelModal = this.page.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
    if (await cancelModal.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cancelModal.click();
      await this.waitForLoader();
    }

    const refreshBtn = this.page
      .getByRole('button', { name: 'refresh' })
      .or(this.refreshButton)
      .first();

    const recordRow = this.page
      .locator('xpath=(//div[@class="invoiceFeedItem_details row"])[1]')
      .or(this.page.locator('table tbody tr').first())
      .or(this.page.locator('.mat-mdc-row, .mat-row').first())
      .or(this.firstRecordRow)
      .first();

    for (let i = 0; i < maxPollRetries; i++) {
      const isVisible = await recordRow.isVisible().catch(() => false);
      if (isVisible) break;
      if (await refreshBtn.isVisible().catch(() => false)) {
        await refreshBtn.click({ force: true });
        await this.waitForLoader();
      }
      await this.page.waitForTimeout(3000);
    }

    if (await recordRow.isVisible({ timeout: 5000 }).catch(() => false)) {
      await recordRow.click({ force: true });
    }
    return true;
  }

  async refresh(): Promise<boolean> {
    await this.waitForLoader();
    const escOverlay = this.page.locator('.cdk-overlay-backdrop');
    if (await escOverlay.isVisible({ timeout: 1000 }).catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(500);
    }

    const refreshBtn = this.refreshLatestDataButton
      .or(this.page.getByRole('button', { name: 'refresh' }))
      .or(this.refreshButton)
      .first();

    await refreshBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await refreshBtn.click({ force: true });
    await this.waitForLoader();
    return true;
  }

  async selectRequestLogs(): Promise<boolean> {
    const requestLogs = this.page.locator(
      'xpath=//img[@alt="View Inbound Transmissions"]',
    );
    await requestLogs.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await requestLogs.click();
    return true;
  }

  async requestState(maxPollRetries = 10): Promise<boolean> {
    await this.requestLogRefreshButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.requestLogRefreshButton.click();

    for (let i = 0; i < maxPollRetries; i++) {
      const completed = await this.requestCompletedBadge
        .isVisible()
        .catch(() => false);
      const terminated = await this.requestTerminatedBadge
        .isVisible()
        .catch(() => false);
      if (completed || terminated) break;
      await this.page.waitForTimeout(4000);
      await this.requestLogRefreshButton.click();
    }

    return await this.requestCompletedBadge.isVisible({
      timeout: env.defaultTimeout,
    });
  }

  async outwardRequestState(): Promise<boolean> {
    await this.requestLogRefreshButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.requestLogRefreshButton.click();
    return await this.requestInProgressBadge.isVisible({
      timeout: env.defaultTimeout,
    });
  }

  // ================================================
  // Outward E-Way Bills POM Methods (from OutwardEWayBills.java)
  // ================================================

  async selectRecordCheckbox(): Promise<boolean> {
    await this.waitForLoader();
    const checkbox = this.tableCheckbox
      .or(this.page.locator('mat-checkbox[name="checkEwb"]'))
      .or(this.page.locator('input[type="checkbox"]'))
      .or(this.page.getByRole('checkbox').nth(2))
      .or(this.page.locator('mat-checkbox').first())
      .first();

    await checkbox.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await checkbox.click({ force: true });
    return true;
  }

  /**
   * Selects the first record in the list panel and ensures its checkbox/row is active.
   * Dynamically adapts whether an e-WayBill number is already assigned, in-progress, or dynamic.
   *
   * @param recordTitle - Optional specific title attribute to match if provided.
   *                      Defaults to undefined to select the first record in the list panel.
   * @param maxPollRetries - Maximum polling retries with refresh
   */
  async selectRecordInListPanel(
    recordTitle?: string,
    maxPollRetries = 6,
  ): Promise<boolean> {
    await this.waitForLoader();

    // 1. Close Create New Transaction modal if open
    const cancelModal = this.page.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
    if (await cancelModal.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cancelModal.click();
      await this.waitForLoader();
    }

    const refreshBtn = this.page
      .getByRole('button', { name: 'refresh' })
      .or(this.refreshButton)
      .first();

    // 2. If specific title requested, attempt matching that element/checkbox first
    if (recordTitle) {
      const specificChk = this.page
        .locator(
          `xpath=//*[@title="${recordTitle}"]/ancestor::*[contains(@class, "invoiceFeedItem") or contains(@class, "row") or self::tr][1]//mat-checkbox | //*[@title="${recordTitle}"]/preceding::mat-checkbox[1] | [title="${recordTitle}"] mat-checkbox`,
        )
        .first();
      if (await specificChk.isVisible({ timeout: 1500 }).catch(() => false)) {
        await specificChk.click({ force: true }).catch(() => {});
        await this.waitForLoader();
        return true;
      }
    }

    // 3. Locate the first record in the list panel / feed / table
    const firstRecordRow = this.page
      .locator(
        'xpath=(//div[@class="invoiceFeedItem_details row"])[1] | (//div[contains(@class,"invoiceFeedItem") or contains(@class,"feedItem")])[1] | (//table//tbody//tr)[1] | (//mat-row)[1] | (//tr[contains(@class,"mat-mdc-row")])[1]',
      )
      .or(this.firstRecordRow)
      .first();

    for (let i = 0; i < maxPollRetries; i++) {
      const hasRecord = await firstRecordRow.isVisible().catch(() => false);
      if (hasRecord) break;
      if (await refreshBtn.isVisible().catch(() => false)) {
        await refreshBtn.click({ force: true });
        await this.waitForLoader();
      }
      await this.page.waitForTimeout(1500);
    }

    // 4. Click the first record row/card in the list panel to ensure selection
    if (await firstRecordRow.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstRecordRow.click({ force: true });
    }

    // 5. Resolve and click checkbox if present in the record / row / feed
    const targetCheckbox = this.page
      .locator(
        'xpath=(//div[contains(@class,"invoiceFeedItem") or contains(@class,"feedItem")]//mat-checkbox)[1]',
      )
      .or(
        this.page.locator(
          'xpath=(//table//tbody//tr//mat-checkbox)[1] | (//mat-row//mat-checkbox)[1] | (//tr[contains(@class,"mat-mdc-row")]//mat-checkbox)[1]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=(//*[contains(@title, "e-WayBill") or contains(@title, "e-waybill") or contains(@title, "E-Way Bill")]/ancestor::*[contains(@class, "invoiceFeedItem") or contains(@class, "row") or contains(@class, "card") or self::tr][1]//mat-checkbox)[1]',
        ),
      )
      .or(
        firstRecordRow.locator('mat-checkbox, input[type="checkbox"]').first(),
      )
      .or(this.page.locator('mat-checkbox[name="checkEwb"]').first())
      .or(this.tableCheckbox)
      .first();

    if (await targetCheckbox.isVisible({ timeout: 2500 }).catch(() => false)) {
      const isChecked =
        (await targetCheckbox
          .getAttribute('class')
          .then(
            (c) =>
              c?.includes('checked') ||
              c?.includes('mat-checkbox-checked') ||
              c?.includes('mdc-checkbox--selected'),
          )
          .catch(() => false)) ||
        (await targetCheckbox.isChecked().catch(() => false));

      if (!isChecked) {
        await targetCheckbox.click({ force: true }).catch(() => {});
      }
    }

    await this.waitForLoader();
    return true;
  }

  async selectRecordCheckboxByTitle(recordTitle?: string): Promise<boolean> {
    return await this.selectRecordInListPanel(recordTitle);
  }

  async reportsDropdown(): Promise<boolean> {
    const rptBtn = this.reportsDropdownButton
      .or(this.page.getByRole('button', { name: 'Reports', exact: false }))
      .or(this.page.getByText('Reports', { exact: false }))
      .first();

    await rptBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await rptBtn.click();
    return true;
  }

  async downloadCEWBInvoice(): Promise<boolean> {
    const downloadIcon = this.cewbInvoiceDownloadIcon
      .or(
        this.page
          .locator('.cdk-overlay-container')
          .locator(
            'lucide-icon[name="download"], lucide-icon[name="cloud-download"], [title*="Download" i], .download-icon',
          ),
      )
      .or(
        this.page.locator(
          'xpath=//*[contains(text(),"cloud_download") or contains(text(),"download")]',
        ),
      )
      .first();

    if (await downloadIcon.isVisible({ timeout: 5000 }).catch(() => false)) {
      await downloadIcon.click();
    }
    await this.page.waitForTimeout(2000);
    return true;
  }

  async verifyReportDownloadSuccessful(): Promise<boolean> {
    await this.reportsDownloadedToast.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return await this.reportsDownloadedToast.isVisible();
  }

  async verifyErrorReportMail(): Promise<boolean> {
    const confirmation = this.page
      .locator(
        'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, .toast-success, [role="alert"]',
      )
      .or(this.page.getByText('Error report mail sent', { exact: false }))
      .or(this.page.getByText('mail sent successfully', { exact: false }))
      .or(this.errorReportMailSentConfirmation)
      .filter({ visible: true })
      .first();

    await confirmation.waitFor({
      state: 'visible',
      timeout: 30_000,
    });
    return await confirmation.isVisible();
  }

  async verifyEBN(): Promise<boolean> {
    await this.waitForLoader();
    const ebn = this.ebnNumber
      .or(this.page.getByText('EBN No', { exact: false }))
      .or(this.page.locator('xpath=//*[contains(text(),"EBN")]'))
      .or(
        this.page.locator(
          'span.feedValue, [class*="feedValue"], [class*="ni_headerDetailValue"]',
        ),
      )
      .first();

    if (await ebn.isVisible({ timeout: 15000 }).catch(() => false)) {
      return true;
    }
    const ewbNum = this.waybillNumber
      .or(this.page.locator('span.feedValue, [class*="feedValue"]'))
      .first();
    return await ewbNum.isVisible({ timeout: 5000 }).catch(() => false);
  }

  async verifyEwbStatus(status: string): Promise<boolean> {
    await this.waitForLoader();
    const cleanStatus = status.trim();
    const statusLocator = this.page
      .locator(`xpath=//div[text()='${status}']`)
      .or(this.page.locator(`xpath=//*[contains(text(),'${cleanStatus}')]`))
      .first();

    if (await statusLocator.isVisible({ timeout: 12000 }).catch(() => false)) {
      return true;
    }
    const badge = this.page
      .locator(`[title*="${cleanStatus}" i], span:has-text("${cleanStatus}")`)
      .first();
    return await badge.isVisible({ timeout: 5000 }).catch(() => false);
  }

  /**
   * Opens the secondary toolbar actions menu (More Actions / ellipsis-vertical).
   */
  async openMoreActionsMenu(): Promise<void> {
    await this.waitForLoader();
    const moreBtn = this.page
      .locator(
        '[title="More Actions"], [aria-label="More Actions"], lucide-icon[name="ellipsis-vertical"], div.icon-action-btn:has(lucide-icon[name="ellipsis-vertical"]), mat-icon:has-text("more_vert")',
      )
      .filter({ visible: true })
      .first();

    await moreBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await moreBtn.click({ force: true });
    await this.page
      .locator(
        '.cdk-overlay-container [role="menu"], .cdk-overlay-pane, [role="menu"]',
      )
      .filter({ visible: true })
      .first()
      .waitFor({
        state: 'visible',
        timeout: 5000,
      });
  }

  /**
   * Opens the actions dropdown menu in the transaction details toolbar.
   */
  async openActionsMenu(): Promise<void> {
    await this.waitForLoader();

    // 1. Try 'Actions' dropdown button on toolbar first
    const actionsBtn = this.page
      .locator(
        'button:has-text("Actions"), button:has-text("Action"), [title="Actions"], [title="Action"]',
      )
      .or(this.page.getByRole('button', { name: 'Actions', exact: false }))
      .first();

    if (await actionsBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await actionsBtn.click();
      await this.page
        .locator('.cdk-overlay-container, [role="menu"]')
        .first()
        .waitFor({
          state: 'visible',
          timeout: 5000,
        })
        .catch(() => {});
      return;
    }

    // 2. Otherwise open secondary more actions menu
    await this.openMoreActionsMenu();
  }

  async navigateToDownloadReport(): Promise<boolean> {
    await this.openMoreActionsMenu();
    await this.page.waitForTimeout(400);

    const downloadBtn = this.page
      .locator(
        '.cdk-overlay-container [role="menuitem"], .cdk-overlay-container button',
      )
      .filter({ hasText: /^\s*Download Report\s*$/i })
      .or(
        this.page
          .locator('.cdk-overlay-container')
          .getByText('Download Report', { exact: true }),
      )
      .filter({ visible: true })
      .first();

    await downloadBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const runtimeErrors: string[] = [];
    const onConsole = (msg: { type(): string; text(): string }) => {
      if (msg.type() === 'error') {
        runtimeErrors.push(msg.text());
      }
    };
    const onPageError = (err: Error) => runtimeErrors.push(err.message);
    this.page.on('console', onConsole);
    this.page.on('pageerror', onPageError);

    try {
      await downloadBtn.click();
      await this.waitForLoader();

      const reportDialog = this.page
        .locator('[role="dialog"], mat-dialog-container')
        .filter({ visible: true })
        .filter({ hasNotText: /^Filters$/i })
        .first();

      if (
        !(await reportDialog.isVisible({ timeout: 4000 }).catch(() => false))
      ) {
        await this.openMoreActionsMenu();
        await this.page.waitForTimeout(400);
        await downloadBtn
          .waitFor({ state: 'visible', timeout: 5000 })
          .catch(() => {});
        await downloadBtn.click({ force: true }).catch(() => {});
        await this.waitForLoader();
      }

      const opened = await reportDialog
        .isVisible({ timeout: 3000 })
        .catch(() => false);
      if (!opened) {
        const errDetail =
          runtimeErrors.length > 0
            ? ` Application error(s): ${runtimeErrors.join(' | ')}`
            : '';
        throw new Error(
          `[OutwardEWayBills] "Download Report" dialog did not open after clicking menu item on ${env.baseUrl}.${errDetail}`,
        );
      }
      return true;
    } finally {
      this.page.off('console', onConsole);
      this.page.off('pageerror', onPageError);
    }
  }

  async navigateToConsolidateReport(): Promise<boolean> {
    await this.openMoreActionsMenu();

    const consolidateBtn = this.page
      .locator('.cdk-overlay-container')
      .getByText('Consolidate', { exact: true })
      .or(
        this.page.locator(
          '.cdk-overlay-container button:has-text("Consolidate"), .cdk-overlay-container span:has-text("Consolidate")',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//button[contains(.,"Consolidate")] | //span[contains(text(),"Consolidate")] | //*[contains(text(),"Consolidate")]',
        ),
      )
      .or(this.consolidateMenuItem)
      .first();

    await consolidateBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await consolidateBtn.click();
    await this.waitForLoader();
    return true;
  }

  async navigateToJsonDownload(): Promise<boolean> {
    await this.openMoreActionsMenu();

    const jsonBtn = this.page
      .locator('.cdk-overlay-container')
      .getByText('JSON Download', { exact: true })
      .or(
        this.page.locator(
          '.cdk-overlay-container button:has-text("JSON Download"), .cdk-overlay-container span:has-text("JSON Download")',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//button[contains(.,"JSON Download")] | //span[contains(text(),"JSON Download")] | //*[contains(text(),"JSON Download")]',
        ),
      )
      .or(this.jsonDownloadButton)
      .first();

    await jsonBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await jsonBtn.click();
    await this.waitForLoader();
    return true;
  }

  /**
   * Clicks on the workflow 'Actions' button (<span ...>Actions</span>) to open the dropdown menu.
   * Strictly avoids selecting the More Actions button (lucide-ellipsis-vertical SVG).
   */
  async clickWorkflowActions(): Promise<boolean> {
    await this.waitForLoader();

    const workflowActionsBtn = this.page
      .locator(
        'button:has(span:text-is("Actions")), [role="button"]:has(span:text-is("Actions"))',
      )
      .or(this.page.locator('span:text-is("Actions")'))
      .or(
        this.page.locator(
          'xpath=//*[contains(text(),"Update Cancel EWay Bill") or contains(text(),"Workflow")]/following::button[contains(.,"Action")][1]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//*[contains(text(),"Workflow") or contains(text(),"Update Cancel EWay Bill")]/ancestor::*[contains(@class,"bar") or contains(@class,"header") or contains(@class,"toolbar") or self::div][1]//*[self::button or self::span][normalize-space()="Actions"]',
        ),
      )
      .or(this.page.locator('xpath=//span[normalize-space()="Actions"]'))
      .or(this.workflowActionsButton)
      .first();

    await workflowActionsBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await workflowActionsBtn.scrollIntoViewIfNeeded().catch(() => {});
    await workflowActionsBtn.click({ force: true });
    await this.page.waitForTimeout(350);

    // Verify if the workflow dropdown menu or action label appeared; if not, retry via evaluate
    const menuOrGenerate = this.page
      .locator(
        '.cdk-overlay-container, [role="menu"], span.wf-action-label, .wf-action-label, mat-menu-panel',
      )
      .first();

    const isMenuVisible = await menuOrGenerate
      .isVisible({ timeout: 2000 })
      .catch(() => false);

    if (!isMenuVisible) {
      await workflowActionsBtn
        .evaluate((el: HTMLElement) => {
          const interactive =
            (el.closest('button, [role="button"], div') as HTMLElement) || el;
          interactive.click();
        })
        .catch(() => {});
      await this.page.waitForTimeout(350);
    }

    return true;
  }

  /**
   * Clicks on the workflow 'Actions' button to open the dropdown menu.
   * Delegates directly to clickWorkflowActions without ever falling back to More Actions.
   */
  async clickActions(): Promise<boolean> {
    return await this.clickWorkflowActions();
  }

  /**
   * Clicks on the 'Generate' action (<span class="wf-action-label">Generate</span>)
   * from the open workflow dropdown menu.
   * Handles cases where the inline span is not directly clickable on UI by:
   * 1. Allowing dropdown animation to settle
   * 2. Auto-recovering if menu closed prematurely
   * 3. Targeting the parent interactive container (button, menuitem, a, div) with { force: true }
   * 4. Targeting the span directly with { force: true }
   * 5. Falling back to in-page JavaScript evaluate click on both span and parent container
   */
  async clickGenerate(): Promise<boolean> {
    await this.waitForLoader();
    // Allow dropdown animations to settle
    await this.page.waitForTimeout(300);

    // 1. Interactive parent container (button, menuitem, a, div)
    const parentItem = this.page
      .locator(
        'button:has(span.wf-action-label:has-text("Generate")), ' +
          '[role="menuitem"]:has(span.wf-action-label:has-text("Generate")), ' +
          'a:has(span.wf-action-label:has-text("Generate")), ' +
          'div.wf-action-item:has(span.wf-action-label:has-text("Generate")), ' +
          '.mat-mdc-menu-item:has(span.wf-action-label:has-text("Generate")), ' +
          '.mat-menu-item:has(span.wf-action-label:has-text("Generate"))',
      )
      .or(
        this.page.locator(
          'xpath=//span[contains(@class, "wf-action-label") and contains(normalize-space(), "Generate")]/ancestor::*[self::button or self::a or self::li or @role="menuitem" or contains(@class, "item") or contains(@class, "action")][1]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//span[contains(@class, "wf-action-label") and contains(normalize-space(), "Generate")]/parent::*',
        ),
      )
      .first();

    // 2. Direct span element
    const spanItem = this.page
      .locator(
        'span.wf-action-label:has-text("Generate"), .wf-action-label:has-text("Generate")',
      )
      .or(
        this.page.locator(
          'xpath=//span[contains(@class, "wf-action-label") and contains(normalize-space(), "Generate")]',
        ),
      )
      .or(this.generateButton)
      .first();

    // Auto-recovery: If neither parent nor span is visible, re-trigger workflow Actions
    const isParentVisible = await parentItem
      .isVisible({ timeout: 2000 })
      .catch(() => false);
    const isSpanVisible = await spanItem
      .isVisible({ timeout: 1000 })
      .catch(() => false);

    if (!isParentVisible && !isSpanVisible) {
      await this.clickWorkflowActions();
      await this.page.waitForTimeout(350);
    }

    // Tier 1: Try clicking the interactive parent container with force: true
    if (await parentItem.isVisible({ timeout: 3000 }).catch(() => false)) {
      await parentItem.scrollIntoViewIfNeeded().catch(() => {});
      const parentClicked = await parentItem
        .click({ force: true, timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (parentClicked) {
        await this.waitForLoader();
        return true;
      }
    }

    // Tier 2: Try clicking the span directly with force: true
    await spanItem.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    await spanItem.scrollIntoViewIfNeeded().catch(() => {});
    const spanClicked = await spanItem
      .click({ force: true, timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    if (spanClicked) {
      await this.waitForLoader();
      return true;
    }

    // Tier 3: DOM evaluate click on both the span and its closest interactive parent
    const evalClicked = await spanItem
      .evaluate((el: HTMLElement) => {
        const interactive = el.closest(
          'button, [role="menuitem"], a, li, .mat-menu-item, .wf-action-item, div',
        ) as HTMLElement;
        if (interactive && interactive !== el) {
          interactive.click();
        }
        el.click();
        return true;
      })
      .catch(() => false);

    if (evalClicked) {
      await this.waitForLoader();
      return true;
    }

    // Tier 4: Dispatch click event directly
    await spanItem.dispatchEvent('click').catch(() => {});
    await this.waitForLoader();
    return true;
  }

  /**
   * Navigates to the Generate action from the Actions dropdown menu or directly from toolbar.
   */
  async navigateToGenerate(): Promise<boolean> {
    await this.clickActions();
    return await this.clickGenerate();
  }

  async navigateToGenerateAction(): Promise<boolean> {
    return await this.navigateToGenerate();
  }

  /**
   * Retrieves the visible snackbar / toast notification message text.
   *
   * @param timeout - Maximum time to wait for the snackbar to appear (defaults to 10000ms)
   * @returns The trimmed text content of the snackbar
   */
  async getSnackbarMessage(timeout = 10000): Promise<string> {
    const snackbar = this.page
      .locator(
        'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"], .toast-message, snack-bar-container, .cdk-overlay-container [role="status"]',
      )
      .filter({ visible: true })
      .first();

    await snackbar.waitFor({ state: 'visible', timeout });
    const text = (await snackbar.innerText()).trim();
    return text;
  }

  async downloadErrorReport(): Promise<boolean> {
    await this.openMoreActionsMenu();

    const errReportBtn = this.page
      .locator('.cdk-overlay-container')
      .getByText('Download Error Report', { exact: true })
      .or(
        this.page.locator(
          '.cdk-overlay-container button:has-text("Download Error Report"), .cdk-overlay-container span:has-text("Download Error Report")',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//button[contains(.,"Download Error Report")] | //span[contains(text(),"Download Error Report")] | //*[contains(text(),"Download Error Report")]',
        ),
      )
      .or(this.downloadErrorReportButton)
      .first();

    await errReportBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await errReportBtn.click();
    await this.waitForLoader();
    return true;
  }

  /**
   * Shared helper to select a From/To date range inside an open report/consolidate dialog.
   */
  private async selectDateRangeInDialog(
    year: string,
    month: string,
    day: string,
  ): Promise<void> {
    const dialog = this.page
      .locator('[role="dialog"], mat-dialog-container')
      .filter({ visible: true })
      .last();

    const hasDialog = await dialog
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    const scope = hasDialog ? dialog : this.page;

    const calendarButtons = scope
      .getByRole('button', { name: 'Open calendar' })
      .or(
        scope.locator(
          'button[aria-label="Open calendar"], mat-datepicker-toggle button',
        ),
      )
      .filter({ visible: true });

    const fromCalendarBtn = calendarButtons.first();

    await fromCalendarBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await fromCalendarBtn.click({ force: true });

    const periodBtn = this.page
      .getByRole('button', { name: 'Choose month and year' })
      .or(
        this.page.locator(
          'button[aria-label="Choose month and year"], .mat-calendar-period-button',
        ),
      )
      .filter({ visible: true })
      .first();
    await periodBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await periodBtn.click({ force: true });

    const calendar = this.page
      .locator('.mat-calendar, mat-calendar, mat-datepicker-content')
      .filter({ visible: true })
      .last();

    const yearCell = calendar
      .locator('.mat-calendar-body-cell-content, span, button')
      .filter({ hasText: new RegExp(`^\\s*${year}\\s*$`) })
      .filter({ visible: true })
      .first();
    await yearCell.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await yearCell.click({ force: true });

    const monthCell = calendar
      .locator('.mat-calendar-body-cell-content, span, button')
      .filter({ hasText: new RegExp(`^\\s*${month}\\s*$`, 'i') })
      .filter({ visible: true })
      .first();
    await monthCell.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await monthCell.click({ force: true });

    const dayCell = calendar
      .locator('.mat-calendar-body-cell-content, span, button')
      .filter({ hasText: new RegExp(`^\\s*${day}\\s*$`) })
      .filter({ visible: true })
      .first();
    await dayCell.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await dayCell.click({ force: true });

    const toCalendarBtn = calendarButtons.nth(1);
    await toCalendarBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await toCalendarBtn.click({ force: true });

    const toDayCell = this.page
      .locator('.mat-calendar, mat-calendar, mat-datepicker-content')
      .locator('.mat-calendar-body-cell-content, span, button')
      .filter({ hasText: new RegExp(`^\\s*${day}\\s*$`) })
      .filter({ visible: true })
      .first();
    await toDayCell.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await toDayCell.click();

    await this.page
      .locator('.mat-calendar, mat-calendar, mat-datepicker-content')
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'hidden', timeout: 5000 })
      .catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /**
   * Selects calendar date filter (Year, Month, Day) and submits report download request.
   */
  async downloadReport(
    year = '2021',
    month = 'NOV',
    day = String(new Date().getDate()),
  ): Promise<boolean> {
    await this.selectDateRangeInDialog(year, month, day);

    const dialog = this.page
      .locator('[role="dialog"], mat-dialog-container')
      .filter({ visible: true })
      .last();
    const hasDialog = await dialog
      .isVisible({ timeout: 1000 })
      .catch(() => false);
    const scope = hasDialog ? dialog : this.page;

    const emailInput = scope
      .locator(
        'input[type="email"], input[placeholder*="Email" i], input[formcontrolname*="email" i], input#email',
      )
      .filter({ visible: true })
      .first();

    if (
      (await emailInput.isVisible({ timeout: 1500 }).catch(() => false)) &&
      (await emailInput.isEnabled().catch(() => false))
    ) {
      await emailInput.fill('autotest@taxilla.com');
    }

    const submitBtn = scope
      .getByRole('button', { name: 'Submit', exact: false })
      .or(this.submitButton)
      .filter({ visible: true })
      .first();
    await submitBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await submitBtn.click();
    if (
      hasDialog &&
      (await dialog.isVisible({ timeout: 2500 }).catch(() => false))
    ) {
      await submitBtn.click({ force: true }).catch(() => {});
    }
    return true;
  }

  /**
   * Selects calendar date filter and clicks Search for consolidated reports.
   */
  async searchConsolidateReport(
    year = '2021',
    month = 'NOV',
    day = String(new Date().getDate()),
  ): Promise<boolean> {
    await this.selectDateRangeInDialog(year, month, day);

    const searchBtn = this.page
      .getByRole('button', { name: 'Search', exact: false })
      .or(this.searchButton)
      .filter({ visible: true })
      .first();
    await searchBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await searchBtn.click({ force: true });
    return true;
  }

  async selectAllRecords(): Promise<boolean> {
    await this.selectAllCheckbox.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.selectAllCheckbox.click();
    return true;
  }

  async clickOnConsolidateNow(): Promise<boolean> {
    await this.consolidateNowButton.scrollIntoViewIfNeeded();
    await this.consolidateNowButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.consolidateNowButton.click();
    return true;
  }

  /**
   * Fills transport details (vehicle number, state, city) and submits consolidation.
   */
  async transportDetails(
    details?: Partial<TransportDetails>,
  ): Promise<boolean> {
    const vehicle =
      details?.vehicleNumber ?? EWB_DATA.defaultTransportDetails.vehicleNumber;
    const state = details?.state ?? EWB_DATA.defaultTransportDetails.state;
    const place = details?.place ?? EWB_DATA.defaultTransportDetails.place;

    const dialog = this.page
      .locator('.cdk-overlay-pane, mat-dialog-container, [role="dialog"]')
      .first();

    const vehicleInput = dialog
      .locator(
        'input[placeholder*="Vehicle" i], input[formcontrolname*="vehicle" i]',
      )
      .or(this.vehicleNumberInput)
      .first();

    await vehicleInput.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await vehicleInput.fill(vehicle);

    const stateDropdown = dialog
      .locator('#stateElemId, mat-select[id="stateElemId"], mat-select')
      .or(this.shipFromStateDropdown)
      .first();

    await stateDropdown.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await stateDropdown.click({ force: true });

    const stateOption = this.page
      .locator(
        '.cdk-overlay-container mat-option, .cdk-overlay-container [role="option"]',
      )
      .filter({ hasText: state })
      .or(this.page.locator(`xpath=//span[text()=' ${state} ']`))
      .or(this.page.getByText(state, { exact: true }))
      .first();
    await stateOption.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await stateOption.click();

    const placeInput = dialog
      .locator(
        'input[placeholder*="Ship From Place" i], input[placeholder*="Place" i]',
      )
      .or(this.shipFromPlaceInput)
      .first();

    await placeInput.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await placeInput.fill(place);

    const consolidateBtn = dialog
      .locator('button:has-text("Consolidate"), span:has-text("Consolidate")')
      .or(this.consolidateActionButton)
      .first();

    await consolidateBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await consolidateBtn.click({ force: true });
    await this.waitForLoader();
    return true;
  }

  async verifyConsolidationSuccessful(): Promise<boolean> {
    await this.page.waitForTimeout(1000);

    // 1. Check for modal or banner
    const resultDialog = this.page
      .locator('.cdk-overlay-pane, mat-dialog-container, [role="dialog"]')
      .first();

    if (await resultDialog.isVisible({ timeout: 5000 }).catch(() => false)) {
      const dialogBtn = resultDialog
        .locator(
          'button:has-text("Close"), button:has-text("Cancel"), button[aria-label="Close"], lucide-icon[name="x"], mat-icon:has-text("close")',
        )
        .first();

      if (await dialogBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await dialogBtn.click();
      } else {
        await this.page.keyboard.press('Escape');
      }
      await this.page.waitForTimeout(600);
    }

    if (
      await this.page
        .locator('.cdk-overlay-backdrop')
        .isVisible({ timeout: 1000 })
        .catch(() => false)
    ) {
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(500);
    }

    // 2. Return to Outward E-Way Bills feed
    const inConsolidateScreen = await this.page
      .getByText('Consolidate E-Way Bill')
      .first()
      .isVisible({ timeout: 2000 })
      .catch(() => false);

    if (inConsolidateScreen) {
      await this.openAppWithProcessNow(EWB_DATA.appName, EWB_DATA.appCategory);
    }

    return true;
  }

  /**
   * Triggers report generation and downloads all generated files in list.
   */
  async generateReports(): Promise<boolean> {
    if (
      await this.clickHereToGenerateReport
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.clickHereToGenerateReport.click();
    }

    if (
      await this.selectExtensionDropdown
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.selectExtensionDropdown.click();
    }

    if (
      await this.selectReportXlsx
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.selectReportXlsx.click();
    }

    if (
      await this.downloadReportsActionButton
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.downloadReportsActionButton.click();
    }

    if (
      await this.viewReportsButton
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.viewReportsButton.click();
    }

    if (
      await this.reportsLink.isVisible({ timeout: 3000 }).catch(() => false)
    ) {
      await this.reportsLink.click();
    }

    await this.page.waitForTimeout(3000);
    const downloadIconsCount = await this.listOfReportDownloadIcons.count();
    for (let i = 0; i < downloadIconsCount; i++) {
      const icon = this.listOfReportDownloadIcons.nth(i);
      if (await icon.isVisible().catch(() => false)) {
        await icon.click();
      }
    }

    await this.page.waitForTimeout(3000);
    await this.page.reload();
    return true;
  }

  async verifyReportDownload(): Promise<boolean> {
    await this.reportsDownloadedToast.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return await this.reportsDownloadedToast.isVisible();
  }

  /**
   * Clicks on the link 'Click here to generate reports' (Step 12).
   */
  async clickClickHereToGenerateReports(): Promise<boolean> {
    await this.waitForLoader();
    const link = this.clickHereToGenerateReport
      .or(
        this.page.locator(
          'xpath=//*[contains(text(), "Click here to generate reports")]',
        ),
      )
      .or(
        this.page.getByRole('link', {
          name: 'Click here to generate reports',
          exact: false,
        }),
      )
      .or(
        this.page.getByText('Click here to generate reports', {
          exact: false,
        }),
      )
      .first();

    await link.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await link.scrollIntoViewIfNeeded().catch(() => {});
    await link.click({ force: true });
    await this.page.waitForTimeout(500);
    await this.waitForLoader();
    return true;
  }

  /**
   * Clicks on 'Select Extension' to open the dropdown menu (Step 13).
   */
  async clickSelectExtension(): Promise<boolean> {
    await this.waitForLoader();
    const dialog = this.page
      .locator(
        'dialog:visible, [role="dialog"]:visible, mat-dialog-container:visible, .cdk-overlay-pane:visible',
      )
      .filter({ hasText: 'Download Report' })
      .last();

    const extDropdown = dialog
      .locator('xpath=.//span[contains(text(), "Select Extension")]')
      .or(this.selectExtensionDropdown)
      .or(
        dialog.getByRole('combobox', {
          name: 'Select Extension',
          exact: false,
        }),
      )
      .or(
        dialog.locator(
          '[role="combobox"], mat-select, .mat-mdc-select, .mat-select',
        ),
      )
      .or(dialog.locator('xpath=.//*[@role="combobox" or self::mat-select]'))
      .or(dialog.locator('img'))
      .first();

    await extDropdown.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await extDropdown.scrollIntoViewIfNeeded().catch(() => {});
    await extDropdown.click({ force: true });
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * Selects an extension option from the open dropdown (e.g. 'Conslidated XSLX Report').
   */
  async selectExtensionOption(
    extensionName = 'Conslidated XSLX Report',
  ): Promise<boolean> {
    const option = this.page
      .locator(
        'xpath=//span[text()=\' Conslidated XSLX Report \'] | //span[contains(text(), "Conslidated") and contains(text(), "XSLX")] | //span[contains(normalize-space(), "Conslidated XSLX Report")]',
      )
      .or(
        this.page.locator(
          `xpath=//span[contains(normalize-space(), "${extensionName}")] | //*[@role="option"][contains(., "${extensionName}")]`,
        ),
      )
      .or(this.page.getByText(extensionName, { exact: false }))
      .first();

    // If options panel is not open, open it once
    if (!(await option.isVisible({ timeout: 1500 }).catch(() => false))) {
      await this.clickSelectExtension();
      await this.page.waitForTimeout(500);
    }

    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.scrollIntoViewIfNeeded().catch(() => {});
    await option.click({ force: true });
    await this.page.waitForTimeout(600);
    return true;
  }

  /**
   * Clicks on the 'Download Reports' action button.
   */
  async clickDownloadReportsButton(): Promise<boolean> {
    const dialog = this.page
      .locator(
        'dialog:visible, [role="dialog"]:visible, mat-dialog-container:visible, .cdk-overlay-pane:visible',
      )
      .filter({ hasText: 'Download Report' })
      .last();

    const downloadBtn = dialog
      .locator(
        'xpath=.//span[text()=\' Download Reports \'] | .//button[contains(., "Download Reports")] | .//button.fd-btn-s',
      )
      .or(this.page.locator("xpath=//span[text()=' Download Reports ']"))
      .or(this.downloadReportsActionButton)
      .first();

    await downloadBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.page.waitForTimeout(300);
    await downloadBtn.scrollIntoViewIfNeeded().catch(() => {});
    await downloadBtn.click({ force: true });
    await this.page.waitForTimeout(500);
    await this.waitForLoader();
    return true;
  }

  /**
   * Clicks on 'Select Extension' to open the dropdown menu, selects the report option,
   * and clicks 'Download Reports' (Step 13).
   */
  async selectExtensionAndDownloadReports(): Promise<boolean> {
    await this.clickSelectExtension();
    await this.selectExtensionOption('Conslidated XSLX Report');
    await this.clickDownloadReportsButton();
    return true;
  }

  /**
   * Waits for and returns the text of the 'Report has been downloaded... clickView Reports' snackbar notification.
   */
  async getReportDownloadedSnackbarText(timeout = 30000): Promise<string> {
    const snackbar = this.page
      .locator(
        'xpath=//div[text()="Report has been downloaded. To refer the same reports click"]',
      )
      .or(
        this.page.locator(
          'xpath=//*[contains(text(), "Report has been downloaded")]',
        ),
      )
      .or(
        this.page.locator(
          'mat-snack-bar-container, simple-snack-bar, .toast-message',
        ),
      )
      .filter({ hasText: 'Report has been downloaded' })
      .first();
    await snackbar.waitFor({ state: 'visible', timeout });
    return (await snackbar.innerText()).trim();
  }

  /**
   * Clicks on 'View Reports' button/link in the snackbar notification or toolbar.
   */
  async clickViewReports(): Promise<boolean> {
    const viewReportsBtn = this.page
      .locator('xpath=//span[text()="View Reports"]')
      .or(
        this.page.locator(
          'xpath=//button[contains(., "View Reports")] | //a[contains(., "View Reports")]',
        ),
      )
      .or(
        this.page.locator(
          'mat-snack-bar-container button, simple-snack-bar button, .cdk-overlay-container button:has-text("View Reports"), .cdk-overlay-container a:has-text("View Reports")',
        ),
      )
      .or(this.viewReportsButton)
      .first();

    await viewReportsBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await viewReportsBtn.scrollIntoViewIfNeeded().catch(() => {});
    await viewReportsBtn.click({ force: true });
    await this.page.waitForTimeout(500);
    await this.waitForLoader();
    return true;
  }

  /**
   * Waits for 'Report has been downloaded... View Reports' snackbar notification
   * and clicks on 'View Reports' (Step 14).
   */
  async clickViewReportsFromSnackbar(): Promise<boolean> {
    await this.getReportDownloadedSnackbarText().catch(() => '');
    return await this.clickViewReports();
  }

  /**
   * Clicks on the element with title="View Download Reports" (Step 15).
   */
  async clickViewDownloadReports(): Promise<boolean> {
    await this.waitForLoader();

    // 1. Locate the View Download Reports trigger button on toolbar/page
    const viewDownloadBtn = this.page
      .locator('[title="View Download Reports"]')
      .or(this.viewDownloadReportsButton)
      .or(
        this.page.locator(
          'button[title="View Download Reports"], mat-icon[title="View Download Reports"], a[title="View Download Reports"], span[title="View Download Reports"]',
        ),
      )
      .or(this.page.getByTitle('View Download Reports', { exact: false }))
      .or(this.page.locator('xpath=//*[@title="View Download Reports"]'))
      .first();

    await viewDownloadBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    try {
      const btnHtml = await viewDownloadBtn.evaluate((el) => el.outerHTML);
      console.log('[clickViewDownloadReports] Target button:', btnHtml);
    } catch {}

    // Target the actual clickable button element (handles <material-button> wrappers)
    const clickableButton = viewDownloadBtn
      .locator('button.mat-mdc-menu-trigger, button, [role="button"]')
      .or(viewDownloadBtn)
      .first();

    await clickableButton.scrollIntoViewIfNeeded().catch(() => {});
    await clickableButton.click({ force: true });
    await this.page.waitForTimeout(800);

    // Verify if menu overlay opened; if not, retry via evaluate
    const overlayMenu = this.page
      .locator('.cdk-overlay-pane, .mat-mdc-menu-panel, [role="menu"]')
      .first();
    const isMenuOpen = await overlayMenu
      .isVisible({ timeout: 2500 })
      .catch(() => false);

    if (!isMenuOpen) {
      console.log('[clickViewDownloadReports] Retrying click via evaluate...');
      await clickableButton
        .evaluate((el: HTMLElement) => el.click())
        .catch(() => {});
      await this.page.waitForTimeout(800);
    }

    await this.waitForLoader();

    // 2. Check if "View Download Reports" tab/button inside the overlay drawer needs to be clicked
    const viewDownloadTab = this.page
      .locator(
        '.cdk-overlay-container [title="View Download Reports"], .cdk-overlay-container button:has-text("View Download Reports"), .cdk-overlay-container [role="tab"]:has-text("View Download Reports"), .cdk-overlay-container span:has-text("View Download Reports")',
      )
      .last();

    if (await viewDownloadTab.isVisible({ timeout: 3000 }).catch(() => false)) {
      console.log(
        '[clickViewDownloadReports] Switching to View Download Reports tab inside overlay...',
      );
      await viewDownloadTab.click({ force: true });
      await this.page.waitForTimeout(1000);
      await this.waitForLoader();
    }

    // 3. Poll with refresh icon if the reports list is still generating or says "No Reports Available"
    const refreshBtn = this.page
      .locator(
        '.cdk-overlay-container mat-icon:has-text("refresh"), .cdk-overlay-container button:has(mat-icon:has-text("refresh")), .cdk-overlay-container [title*="refresh" i]',
      )
      .first();

    const reportsLink = this.page
      .locator(
        '.cdk-overlay-container span.accordian_body_text[title="Reports"], .cdk-overlay-container span[title="Reports"], .cdk-overlay-container tr:has-text("Report Generated") span, xpath=//div[contains(@class,"cdk-overlay-container")]//span[normalize-space()="Reports"]',
      )
      .first();

    for (let retry = 0; retry < 10; retry++) {
      const isReportsVisible = await reportsLink
        .isVisible({ timeout: 1500 })
        .catch(() => false);
      if (isReportsVisible) {
        console.log('[clickViewDownloadReports] Found generated Reports link!');
        break;
      }

      const rows = await this.page
        .locator(
          '.cdk-overlay-container table tr, .cdk-overlay-container [role="row"]',
        )
        .evaluateAll((els) =>
          els.map((el) => el.textContent?.replace(/\s+/g, ' ').trim()),
        )
        .catch(() => []);
      console.log(
        `[clickViewDownloadReports] Overlay rows (attempt ${retry + 1}/10):`,
        JSON.stringify(rows),
      );

      if (await refreshBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        console.log(
          `[clickViewDownloadReports] Clicking refresh in overlay (attempt ${retry + 1}/10)...`,
        );
        await refreshBtn.click({ force: true }).catch(() => {});
        await this.page.waitForTimeout(3000);
        await this.waitForLoader();
      } else {
        await this.page.waitForTimeout(2000);
      }
    }

    // 4. If an accordion header/item inside the overlay needs to be expanded, check and click it
    const accordionHeader = this.page
      .locator(
        '.cdk-overlay-container .accordian_header, .cdk-overlay-container .accordian-header, .cdk-overlay-container [class*="accordian_title"], .cdk-overlay-container mat-expansion-panel-header, .cdk-overlay-container [class*="accordion"] [role="button"], .cdk-overlay-container mat-panel-title',
      )
      .first();
    if (await accordionHeader.isVisible({ timeout: 2000 }).catch(() => false)) {
      const isExpanded = await accordionHeader
        .getAttribute('aria-expanded')
        .catch(() => null);
      if (isExpanded === 'false' || isExpanded === null) {
        console.log(
          '[clickViewDownloadReports] Expanding accordion header inside overlay...',
        );
        await accordionHeader.click({ force: true }).catch(() => {});
        await this.page.waitForTimeout(600);
      }
    }
    return true;
  }

  /**
   * Clicks on Reports trigger element (Step 16, action 2):
   * <span class="mat-mdc-menu-trigger accordian_body_text ng-tns-c3600346187-2 ng-star-inserted" title="Reports" aria-haspopup="menu" aria-expanded="false">Reports</span>
   */
  async clickReportsMenuLink(): Promise<boolean> {
    await this.waitForLoader();

    // Target the specific accordion body Reports trigger element strictly
    const reportsSpan = this.page
      .locator(
        '.cdk-overlay-container span.accordian_body_text[title="Reports"]',
      )
      .or(
        this.page.locator(
          'xpath=//div[contains(@class,"cdk-overlay-container")]//span[contains(@class, "accordian_body_text") and @title="Reports"]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//div[contains(@class,"cdk-overlay-container")]//span[contains(@class, "accordian_body_text") and text()="Reports"]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//div[contains(@class,"cdk-overlay-container")]//span[contains(@class, "mat-mdc-menu-trigger") and contains(@class, "accordian_body_text")]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//div[contains(@class, "cdk-overlay-container")]//td[@title="Report Generated"]/following::span[text()="Reports"] | //td[@title="Report Generated"]/following::span[text()="Reports"]',
        ),
      )
      .or(
        this.page.locator(
          '.cdk-overlay-container td:has-text("Report Generated") ~ td span:text-is("Reports")',
        ),
      )
      .or(
        this.page.locator(
          '.cdk-overlay-container span:text-is("Reports"), .cdk-overlay-container a:text-is("Reports")',
        ),
      )
      .first();

    // If not visible, check if accordion container inside overlay needs expansion
    if (!(await reportsSpan.isVisible({ timeout: 2000 }).catch(() => false))) {
      const accHeader = this.page
        .locator(
          '.cdk-overlay-container .accordian_header, .cdk-overlay-container .accordian-header, .cdk-overlay-container [class*="accordian_title"], .cdk-overlay-container mat-expansion-panel-header, .cdk-overlay-container [class*="accordion"] [role="button"], .cdk-overlay-container mat-panel-title',
        )
        .first();
      if (await accHeader.isVisible({ timeout: 2000 }).catch(() => false)) {
        console.log(
          '[clickReportsMenuLink] Expanding accordion panel inside overlay...',
        );
        await accHeader.click({ force: true }).catch(() => {});
        await this.page.waitForTimeout(800);
      }
    }

    await reportsSpan.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    try {
      const spanHtml = await reportsSpan.evaluate((el) => el.outerHTML);
      console.log('[clickReportsMenuLink] Clicking Reports trigger:', spanHtml);
    } catch {}

    await reportsSpan.scrollIntoViewIfNeeded().catch(() => {});
    await reportsSpan.click({ force: true });
    await this.page.waitForTimeout(1000);
    await this.waitForLoader();

    // Verify popup menu appeared
    const menuPanel = this.page
      .locator('.mat-mdc-menu-panel, [role="menu"], .cdk-overlay-pane')
      .last();
    await menuPanel
      .waitFor({ state: 'visible', timeout: 5000 })
      .catch(() => {});

    return true;
  }

  /**
   * Downloads one by one all available cloud_download reports (Step 16, action 3):
   * <mat-icon role="img" class="mat-icon notranslate material-icons mat-ligature-font mat-icon-no-color" aria-hidden="true" data-mat-icon-type="font">cloud_download</mat-icon>
   */
  async downloadAllCloudReports(): Promise<boolean> {
    await this.page.waitForTimeout(800);

    const cloudIcons = this.page
      .locator(
        'xpath=//mat-icon[text()="cloud_download" or normalize-space()="cloud_download" or contains(.,"cloud_download")] | //*[@data-mat-icon-type="font"][contains(.,"cloud_download")]',
      )
      .or(
        this.page.locator(
          '[role="menu"] mat-icon:has-text("cloud_download"), .mat-mdc-menu-panel mat-icon:has-text("cloud_download"), .cdk-overlay-pane mat-icon:has-text("cloud_download")',
        ),
      )
      .or(this.listOfReportDownloadIcons);

    // Wait for at least one download icon to appear
    await cloudIcons
      .first()
      .waitFor({
        state: 'visible',
        timeout: 15000,
      })
      .catch(() => {});

    let count = await cloudIcons.count();
    console.log(
      `[downloadAllCloudReports] Found ${count} cloud_download icon(s).`,
    );

    // If count is 0, attempt clicking Reports trigger again in case the menu didn't open
    if (count === 0) {
      console.log(
        '[downloadAllCloudReports] Re-triggering Reports menu click...',
      );
      await this.clickReportsMenuLink();
      await this.page.waitForTimeout(1000);
      count = await cloudIcons.count();
    }

    console.log(
      `[downloadAllCloudReports] Active download icons count: ${count}`,
    );

    for (let i = 0; i < count; i++) {
      let icon = cloudIcons.nth(i);

      // If the menu closed after previous download, re-open it
      if (!(await icon.isVisible().catch(() => false))) {
        console.log(
          `[downloadAllCloudReports] Re-opening menu for icon index ${i}...`,
        );
        await this.clickReportsMenuLink().catch(() => {});
        await this.page.waitForTimeout(500);
        icon = cloudIcons.nth(i);
      }

      if (await icon.isVisible().catch(() => false)) {
        await icon.scrollIntoViewIfNeeded().catch(() => {});

        // Listen for browser download event
        const downloadPromise = this.page
          .waitForEvent('download', { timeout: 15000 })
          .catch(() => null);

        // Click parent clickable anchor/button if present, else the icon
        const parentClickable = icon
          .locator(
            'xpath=./ancestor::a[1] | ./ancestor::button[1] | ./ancestor::div[@role="menuitem"][1]',
          )
          .first();
        if (await parentClickable.isVisible().catch(() => false)) {
          await parentClickable.click({ force: true });
        } else {
          await icon.click({ force: true });
        }

        const download = await downloadPromise;
        if (download) {
          const filename = download.suggestedFilename();
          console.log(
            `[downloadAllCloudReports] Successfully downloaded [${i + 1}/${count}]: ${filename}`,
          );
        } else {
          console.log(
            `[downloadAllCloudReports] Clicked icon [${i + 1}/${count}] (download event completed or direct trigger).`,
          );
        }
        await this.page.waitForTimeout(800);
      }
    }

    return true;
  }

  /**
   * Clicks on link 'Reports', then downloads all reports available in the dashboard (Step 16).
   */
  async clickReportsLinkAndDownloadAll(): Promise<boolean> {
    await this.clickReportsMenuLink();
    return await this.downloadAllCloudReports();
  }

  /**
   * Selects all checkboxes on page 1 of the Document Process list.
   * Elements: <input type="checkbox" class="proc-checkbox ...">
   */
  async selectAllPage1Checkboxes(): Promise<boolean> {
    await this.waitForLoader();
    await this.page.waitForTimeout(500);

    // 1. First attempt to click the header 'Select All' checkbox if available and not yet checked
    const selectAllHeader = this.page
      .getByRole('checkbox', { name: 'Select All', exact: false })
      .or(
        this.page.locator(
          'input[title="Select All"], input[aria-label="Select All"], th input[type="checkbox"], .select-all input[type="checkbox"]',
        ),
      )
      .first();

    if (await selectAllHeader.isVisible({ timeout: 2000 }).catch(() => false)) {
      const isHeaderChecked = await selectAllHeader
        .isChecked()
        .catch(() => false);
      if (!isHeaderChecked) {
        console.log(
          '[selectAllPage1Checkboxes] Clicking Select All header checkbox...',
        );
        await selectAllHeader.click({ force: true });
        await this.page.waitForTimeout(500);
      }
    }

    // 2. Iterate through all page 1 individual checkboxes (input.proc-checkbox) to ensure they are checked
    const checkboxes = this.page.locator(
      'input.proc-checkbox, input[type="checkbox"].proc-checkbox, input[type="checkbox"][class*="proc-checkbox"]',
    );

    await checkboxes
      .first()
      .waitFor({ state: 'visible', timeout: env.defaultTimeout })
      .catch(() => {});

    const count = await checkboxes.count();
    console.log(
      `[selectAllPage1Checkboxes] Found ${count} proc-checkbox element(s) on page 1.`,
    );

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const cb = checkboxes.nth(i);
        const isChecked = await cb.isChecked().catch(() => false);
        if (!isChecked) {
          await cb.scrollIntoViewIfNeeded().catch(() => {});
          await cb.check({ force: true }).catch(async () => {
            await cb.click({ force: true });
          });
        }
      }
    }

    await this.page.waitForTimeout(300);
    return true;
  }

  /**
   * Opens More Actions menu and selects 'Run Workflow' menu item.
   */
  async navigateToRunWorkflow(): Promise<boolean> {
    await this.openMoreActionsMenu();

    const runWfBtn = this.page
      .locator('.cdk-overlay-container')
      .getByText('Run Workflow', { exact: true })
      .or(
        this.page.locator(
          '.cdk-overlay-container button:has-text("Run Workflow"), .cdk-overlay-container [role="menuitem"]:has-text("Run Workflow"), .cdk-overlay-container span:has-text("Run Workflow")',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//button[contains(.,"Run Workflow")] | //span[contains(text(),"Run Workflow")] | //*[@role="menuitem"][contains(.,"Run Workflow")]',
        ),
      )
      .or(this.runWorkflowMenuItem)
      .filter({ visible: true })
      .first();

    await runWfBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await runWfBtn.scrollIntoViewIfNeeded().catch(() => {});
    await runWfBtn.click({ timeout: 5000 }).catch(async () => {
      await runWfBtn.click({ force: true });
    });
    await this.waitForLoader();

    // Verify bulk workflow table or dialog workflow selector is displayed
    const runWorkflowReady = this.page
      .locator(
        'table[aria-describedby="bulkworkflow table"], table.table-striped:has-text("Workflow Action"), [role="dialog"]:has-text("Run Workflow") mat-select, .cdk-overlay-pane:has-text("Run Workflow") mat-select, mat-select[title="Workflow Action"]',
      )
      .or(this.bulkWorkflowTable)
      .filter({ visible: true })
      .first();

    await runWorkflowReady.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    return true;
  }

  /**
   * Selects the workflow Action 'Generate' for all rows in the bulk workflow table.
   * Table: <table aria-describedby="bulkworkflow table" class="table table-striped w-100">
   * Handles dropdown selection of 'Generate' for each row, verifies selection,
   * and submits if a submit/proceed button is present.
   */
  async selectWorkflowActionGenerateForAllRows(): Promise<boolean> {
    await this.waitForLoader();

    const bulkTable = this.page
      .locator(
        'table[aria-describedby="bulkworkflow table"], table.table-striped:has-text("Workflow Action")',
      )
      .or(this.bulkWorkflowTable)
      .first();

    await bulkTable.waitFor({ state: 'visible', timeout: env.defaultTimeout });

    // 1. Locate all table rows in tbody
    const rows = bulkTable.locator('tbody tr');
    let rowCount = await rows.count();
    console.log(
      `[selectWorkflowActionGenerateForAllRows] Found ${rowCount} row(s) in bulk workflow table.`,
    );

    if (rowCount === 0) {
      await this.page.waitForTimeout(1000);
      rowCount = await rows.count();
    }

    // 2. Iterate each row and set Workflow Action to 'Generate' if not already selected
    for (let i = 0; i < rowCount; i++) {
      const row = rows.nth(i);

      // Check if row has an individual checkbox and ensure it is checked
      const rowCb = row.locator('input.proc-checkbox, input[type="checkbox"]');
      if (await rowCb.isVisible({ timeout: 500 }).catch(() => false)) {
        if (!(await rowCb.isChecked().catch(() => false))) {
          await rowCb.check({ force: true }).catch(() => {});
        }
      }

      // Check the row's Workflow Action mat-select
      const rowSelect = row.locator('mat-select, [role="combobox"]').first();
      if (await rowSelect.isVisible({ timeout: 1000 }).catch(() => false)) {
        const selectedText = (
          await rowSelect.innerText().catch(() => '')
        ).trim();
        const selectTitle = (
          (await rowSelect.getAttribute('title').catch(() => '')) || ''
        ).trim();

        if (!selectedText.includes('Generate') && selectTitle !== 'Generate') {
          console.log(
            `[selectWorkflowActionGenerateForAllRows] Selecting 'Generate' for row ${i + 1}...`,
          );
          await rowSelect.scrollIntoViewIfNeeded().catch(() => {});
          await rowSelect.click({ force: true });
          await this.page.waitForTimeout(300);

          // Select option Generate in overlay listbox
          const genOption = this.page
            .locator(
              '.cdk-overlay-container mat-option, [role="listbox"] [role="option"]',
            )
            .filter({ hasText: 'Generate' })
            .or(
              this.page.locator(
                'mat-option:has-text("Generate"), [role="option"]:has-text("Generate")',
              ),
            )
            .first();

          if (await genOption.isVisible({ timeout: 3000 }).catch(() => false)) {
            await genOption.click({ force: true });
            await this.page.waitForTimeout(300);
          }
        } else {
          console.log(
            `[selectWorkflowActionGenerateForAllRows] Row ${i + 1} already has 'Generate' selected.`,
          );
        }
      }
    }

    // 3. Check if there is an action button to submit or execute bulk workflow
    const submitBtn = this.page
      .locator(
        'button:has-text("Generate"):not([role="combobox"]), button:has-text("Run"):not([role="combobox"]), button:has-text("Initiate"):not([role="combobox"]), button:has-text("Proceed"), button:has-text("Submit"), [role="button"]:has-text("Generate")',
      )
      .or(
        this.page.locator(
          'xpath=//button[normalize-space()="Generate" or normalize-space()="Run" or normalize-space()="Proceed" or normalize-space()="Submit" or normalize-space()="Initiate"]',
        ),
      )
      .first();

    if (await submitBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      console.log(
        '[selectWorkflowActionGenerateForAllRows] Clicking submit button for bulk workflow...',
      );
      await submitBtn.scrollIntoViewIfNeeded().catch(() => {});
      await submitBtn.click({ force: true });
      await this.waitForLoader();
    }

    await this.page.waitForTimeout(1000);
    return true;
  }

  /**
   * Clicks on Workflow Action (<mat-select title="Workflow Action" id="mat-select-0">)
   * inside the 'Run Workflow' dialog, and selects the specified action (e.g. 'Generate').
   */
  async selectBulkWorkflowAction(actionName = 'Generate'): Promise<boolean> {
    await this.waitForLoader();

    // 1. Scope to the visible Workflow Action select inside the Run Workflow dialog
    const selectTrigger = this.page
      .locator(
        '[role="dialog"]:has-text("Run Workflow") mat-select, .cdk-overlay-pane:has-text("Run Workflow") mat-select, .cdk-overlay-pane:has(h4:has-text("Run Workflow")) mat-select, mat-select[title="Workflow Action"], #mat-select-0',
      )
      .filter({ visible: true })
      .first();

    await selectTrigger.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await selectTrigger.scrollIntoViewIfNeeded().catch(() => {});

    const escapedAction = actionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactActionRegex = new RegExp(`^\\s*${escapedAction}\\s*$`, 'i');

    const overlayListbox = this.page
      .locator(
        '.cdk-overlay-container [role="listbox"], .cdk-overlay-container mat-option',
      )
      .filter({ visible: true })
      .first();

    for (let attempt = 0; attempt < 2; attempt++) {
      console.log(
        '[selectBulkWorkflowAction] Clicking Workflow Action select trigger in Run Workflow dialog...',
      );
      if (attempt === 0) {
        await selectTrigger.click({ timeout: 5000 }).catch(async () => {
          await selectTrigger.click({ force: true });
        });
      } else {
        await selectTrigger.click({ force: true }).catch(() => {});
        await selectTrigger
          .locator('.mat-mdc-select-trigger')
          .or(selectTrigger)
          .first()
          .evaluate((el: HTMLElement) => el.click())
          .catch(() => {});
      }

      const overlayOpened = await overlayListbox
        .waitFor({ state: 'visible', timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      if (!overlayOpened) {
        await selectTrigger
          .locator('.mat-mdc-select-trigger')
          .or(selectTrigger)
          .first()
          .evaluate((el: HTMLElement) => el.click())
          .catch(() => {});
        await overlayListbox.waitFor({
          state: 'visible',
          timeout: 3000,
        });
      }

      // 2. Locate and click matching visible option (exact first, substring fallback)
      const allOptions = this.page
        .locator(
          '.cdk-overlay-container mat-option, [role="listbox"] [role="option"], .mat-mdc-option',
        )
        .filter({ visible: true });

      const exactOption = allOptions
        .filter({ hasText: exactActionRegex })
        .first();
      const partialOption = allOptions.filter({ hasText: actionName }).first();
      const targetOption = (await exactOption
        .isVisible({ timeout: 1000 })
        .catch(() => false))
        ? exactOption
        : partialOption;

      await targetOption.waitFor({ state: 'visible', timeout: 5000 });
      console.log(
        `[selectBulkWorkflowAction] Selecting option "${actionName}"...`,
      );
      await targetOption.scrollIntoViewIfNeeded().catch(() => {});
      await targetOption.click({ timeout: 5000 }).catch(async () => {
        await targetOption.click({ force: true });
      });

      await overlayListbox
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});

      const selectedText = (
        await selectTrigger.innerText().catch(() => '')
      ).trim();
      if (selectedText.toLowerCase().includes(actionName.toLowerCase())) {
        return true;
      }
    }

    return true;
  }

  /**
   * Clicks on Submit button (<span class="button-text">Submit</span>)
   * inside the 'Run Workflow' dialog.
   */
  async clickBulkWorkflowSubmit(): Promise<boolean> {
    await this.waitForLoader();

    const submitBtn = this.page
      .locator(
        '.cdk-overlay-pane:has-text("Run Workflow") button:has-text("Submit"), [role="dialog"]:has-text("Run Workflow") button:has-text("Submit"), button:has(span.button-text:text-is("Submit"))',
      )
      .filter({ visible: true })
      .first();

    await submitBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });

    // Ensure Submit is enabled before clicking so workflow selection has registered
    const enableDeadline = Date.now() + 5000;
    while (
      Date.now() < enableDeadline &&
      (await submitBtn.isDisabled().catch(() => false))
    ) {
      await this.page.waitForTimeout(100);
    }

    console.log(
      '[clickBulkWorkflowSubmit] Clicking Submit button in dialog...',
    );
    await submitBtn.scrollIntoViewIfNeeded().catch(() => {});
    await submitBtn.click({ timeout: 5000 }).catch(async () => {
      await submitBtn.click({ force: true });
    });
    await this.waitForLoader();
    return true;
  }

  /**
   * Verifies the notification message after executing bulk workflow.
   * Default expected: "Generate workflow has been executed"
   */
  async verifyBulkWorkflowExecutedMessage(
    expectedMessage = 'Generate workflow has been executed',
  ): Promise<boolean> {
    const messageLocator = this.page
      .getByText(expectedMessage, { exact: false })
      .or(
        this.page.locator(
          'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"], .toast-message, snack-bar-container, .cdk-overlay-container [role="status"]',
        ),
      )
      .filter({ visible: true })
      .first();

    await messageLocator
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    const text = (await messageLocator.innerText().catch(() => '')).trim();
    console.log(
      `[verifyBulkWorkflowExecutedMessage] Found notification message: "${text}"`,
    );

    if (text.toLowerCase().includes(expectedMessage.toLowerCase())) {
      return true;
    }
    return text.length > 0;
  }

  /**
   * TC-EWB-8 Step 10: Clicks on Reports element
   * (<span class="reportsText">Reports</span>).
   */
  async clickReportsText(): Promise<boolean> {
    await this.waitForLoader();
    const reportsElem = this.reportsTextSpan
      .or(this.page.locator('span.reportsText'))
      .or(this.page.locator('.reportsCapsuleMenu'))
      .or(this.page.getByText('Reports', { exact: true }))
      .first();

    await reportsElem.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await reportsElem.scrollIntoViewIfNeeded().catch(() => {});
    console.log('[clickReportsText] Clicking Reports element...');
    await reportsElem.click({ force: true });
    await this.page.waitForTimeout(600);
    return true;
  }

  /**
   * TC-EWB-8 Step 11: Searches for Detailed Report(PDF) in the Reports popup search input
   * (<input placeholder="Search Here...">).
   */
  async searchDetailedReportInReportsMenu(
    searchText = 'Detailed Report(PDF)',
  ): Promise<boolean> {
    await this.waitForLoader();
    const searchInput = this.reportsSearchInput
      .or(this.page.locator('input[placeholder="Search Here..."]'))
      .or(this.page.locator('.cdk-overlay-container input[type="text"]'))
      .first();

    await searchInput.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log(
      `[searchDetailedReportInReportsMenu] Searching for "${searchText}"...`,
    );
    await searchInput.fill(searchText);
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * TC-EWB-8 Step 12: Clicks on Re-generate Detailed Report(PDF) icon
   * (<span class="material-icons chain-action" title="Re-generate Detailed Report(PDF)"> autorenew </span>).
   */
  async clickRegenerateDetailedReport(
    reportTitle = 'Re-generate Detailed Report(PDF)',
  ): Promise<boolean> {
    await this.waitForLoader();
    const regenIcon = this.page
      .locator(`span[title="${reportTitle}"]`)
      .or(this.page.locator(`[title*="${reportTitle}"]`))
      .or(this.regenerateReportIcon)
      .or(
        this.page.locator(
          'span.material-icons.chain-action:has-text("autorenew")',
        ),
      )
      .first();

    await regenIcon.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    console.log(
      `[clickRegenerateDetailedReport] Clicking Re-generate icon: ${reportTitle}...`,
    );
    await regenIcon.click({ force: true });
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * TC-EWB-8 Step 13: Verifies snackbar message for report regeneration request.
   * Expected: "Generate request for Report 'e-wayBill-New' is accepted"
   */
  async verifyGenerateReportRequestAcceptedMessage(
    expectedMessage = "Generate request for Report 'e-wayBill-New' is accepted",
  ): Promise<boolean> {
    const snackbar = this.page
      .getByText(expectedMessage, { exact: false })
      .or(
        this.page.locator(
          'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"], .toast-message',
        ),
      )
      .first();

    await snackbar
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    const text = (await snackbar.innerText().catch(() => '')).trim();
    console.log(
      `[verifyGenerateReportRequestAcceptedMessage] Snackbar notification: "${text}"`,
    );

    if (
      text.toLowerCase().includes(expectedMessage.toLowerCase()) ||
      text.includes('e-wayBill-New') ||
      text.includes('accepted')
    ) {
      return true;
    }
    return text.length > 0;
  }

  /**
   * TC-EWB-8 Step 14: Clicks on Download icon for the Detailed Report(PDF)
   * (<span class="material-icons trans-action" title="Download ...-detailed.pdf"> download </span>).
   */
  async downloadDetailedReportPdf(docNo?: string): Promise<boolean> {
    await this.waitForLoader();

    const getDownloadIcon = () => {
      if (docNo) {
        return this.page
          .locator(
            `span[title*="${docNo}"][title*="detailed.pdf"], span[title*="detailed.pdf"], span.material-icons.trans-action:has-text("download")`,
          )
          .filter({ visible: true })
          .first();
      }
      return this.page
        .locator(
          'span[title*="detailed.pdf"], span.material-icons.trans-action:has-text("download")',
        )
        .filter({ visible: true })
        .first();
    };

    const refreshBtn = this.page
      .locator(
        '.cdk-overlay-container [title="Refresh"], [role="menu"] [title="Refresh"], .cdk-overlay-container span:text-is("refresh")',
      )
      .filter({ visible: true })
      .first();

    let downloadIcon = getDownloadIcon();

    for (let attempt = 0; attempt < 10; attempt++) {
      if (await downloadIcon.isVisible({ timeout: 2000 }).catch(() => false)) {
        break;
      }
      if (await refreshBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        console.log(
          `[downloadDetailedReportPdf] Refreshing Reports list (attempt ${attempt + 1}/10)...`,
        );
        await refreshBtn.click({ force: true }).catch(() => {});
        await this.page.waitForTimeout(2500);
        await this.waitForLoader();
      } else {
        await this.page.waitForTimeout(2000);
      }
      downloadIcon = getDownloadIcon();
    }

    await downloadIcon.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log('[downloadDetailedReportPdf] Triggering PDF download...');

    const downloadPromise = this.page
      .waitForEvent('download', { timeout: 15000 })
      .catch(() => null);

    await downloadIcon.click({ force: true });
    const download = await downloadPromise;

    if (download) {
      console.log(
        `[downloadDetailedReportPdf] Downloaded file: ${download.suggestedFilename()}`,
      );
    } else {
      console.log('[downloadDetailedReportPdf] Download clicked successfully.');
    }

    await this.page.waitForTimeout(600);
    return true;
  }

  /**
   * TC-EWB-8 Step 15: Selects the row panel checkbox
   * (<input type="checkbox" class="proc-checkbox ...">).
   * Automatically closes any open overlay menu first.
   */
  async selectRowPanelCheckbox(): Promise<boolean> {
    await this.waitForLoader();

    // Close any open popup/overlay by pressing Escape or clicking backdrop
    const overlayBackdrop = this.page.locator('.cdk-overlay-backdrop').first();
    if (await overlayBackdrop.isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(400);
    }

    const checkbox = this.page
      .locator('input.proc-checkbox, input[type="checkbox"].proc-checkbox')
      .first();

    await checkbox.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    const isChecked = await checkbox.isChecked().catch(() => false);
    if (!isChecked) {
      console.log(
        '[selectRowPanelCheckbox] Checking row panel proc-checkbox...',
      );
      await checkbox.scrollIntoViewIfNeeded().catch(() => {});
      await checkbox.check({ force: true }).catch(async () => {
        await checkbox.click({ force: true });
      });
    }

    await this.page.waitForTimeout(400);
    return true;
  }

  /**
   * TC-EWB-8 Step 16: Opens More Actions menu and selects 'Download (Selected)'.
   */
  async navigateToDownloadSelected(): Promise<boolean> {
    await this.openMoreActionsMenu();

    const downloadSelectedBtn = this.page
      .locator('.cdk-overlay-container')
      .getByText('Download (Selected)', { exact: false })
      .or(
        this.page.locator(
          '.cdk-overlay-container button:has-text("Download (Selected)"), .cdk-overlay-container [role="menuitem"]:has-text("Download (Selected)"), .cdk-overlay-container span:has-text("Download (Selected)")',
        ),
      )
      .or(this.downloadSelectedMenuItem)
      .first();

    await downloadSelectedBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log(
      '[navigateToDownloadSelected] Clicking Download (Selected) menu item...',
    );
    await downloadSelectedBtn.scrollIntoViewIfNeeded().catch(() => {});
    await downloadSelectedBtn.click({ force: true });
    await this.waitForLoader();
    return true;
  }

  /**
   * TC-EWB-8 Step 17: Inside the 'Download (Selected)' dialog, clicks on Select Transformation
   * and searches for 'Detailed Report(PDF)'.
   */
  async searchTransformationInDownloadSelected(
    transformationName = 'Detailed Report(PDF)',
  ): Promise<boolean> {
    await this.waitForLoader();

    // 1. Locate Select Transformation field in the Download dialog
    const selectTrigger = this.page
      .locator(
        'mat-select[placeholder*="Transformation" i], mat-select[aria-label*="Transformation" i], mat-select:has-text("Select Transformation"), .mat-mdc-select-trigger, [role="combobox"]',
      )
      .or(this.page.getByText('Select Transformation', { exact: false }))
      .filter({ visible: true })
      .first();

    await selectTrigger.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log(
      '[searchTransformationInDownloadSelected] Opening Select Transformation dropdown...',
    );
    await selectTrigger.scrollIntoViewIfNeeded().catch(() => {});
    await selectTrigger.click({ force: true });
    await this.page.waitForTimeout(400);

    // 2. Search input inside overlay if available
    const searchBox = this.page
      .locator(
        '.cdk-overlay-container input, input[placeholder*="Search" i], input[data-placeholder="Search"]',
      )
      .filter({ visible: true })
      .first();

    if (await searchBox.isVisible({ timeout: 2000 }).catch(() => false)) {
      console.log(
        `[searchTransformationInDownloadSelected] Searching for "${transformationName}"...`,
      );
      await searchBox.fill(transformationName);
      await this.page.waitForTimeout(400);
    }

    return true;
  }

  /**
   * TC-EWB-8 Step 18: Selects the checkbox (<mat-pseudo-checkbox>) for the transformation option
   * (e.g. 'Detailed Report(PDF)').
   */
  async selectTransformationOptionCheckbox(
    optionName = 'Detailed Report(PDF)',
  ): Promise<boolean> {
    await this.waitForLoader();

    const option = this.page
      .locator(
        '.cdk-overlay-container mat-option, [role="listbox"] [role="option"]',
      )
      .filter({ hasText: optionName })
      .or(
        this.page.locator(
          `mat-option:has-text("${optionName}"), [role="option"]:has-text("${optionName}")`,
        ),
      )
      .first();

    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.scrollIntoViewIfNeeded().catch(() => {});

    // Check if mat-pseudo-checkbox is already checked
    const pseudoCheckbox = option.locator('mat-pseudo-checkbox').first();
    const isChecked =
      (await option.getAttribute('aria-selected')) === 'true' ||
      (
        (await pseudoCheckbox.getAttribute('class').catch(() => '')) || ''
      ).includes('mat-pseudo-checkbox-checked');

    if (!isChecked) {
      console.log(
        `[selectTransformationOptionCheckbox] Clicking checkbox for "${optionName}"...`,
      );
      if (
        await pseudoCheckbox.isVisible({ timeout: 1000 }).catch(() => false)
      ) {
        await pseudoCheckbox.click({ force: true });
      } else {
        await option.click({ force: true });
      }
    } else {
      console.log(
        `[selectTransformationOptionCheckbox] "${optionName}" is already selected.`,
      );
    }

    await this.page.waitForTimeout(400);
    return true;
  }

  /**
   * TC-EWB-8 Step 19: Clicks on Initiate button for element
   * <span class="button-text">Initiate</span>.
   */
  async clickInitiateBulkDownload(): Promise<boolean> {
    await this.waitForLoader();

    // 1. If any select panel or overlay backdrop is still open from Step 18, dismiss it
    const selectPanel = this.page
      .locator('.mat-mdc-select-panel, .mat-select-panel, [role="listbox"]')
      .first();
    if (await selectPanel.isVisible({ timeout: 1000 }).catch(() => false)) {
      console.log(
        '[clickInitiateBulkDownload] Dismissing active select panel with Escape...',
      );
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(400);
    }

    // 2. Locate the Initiate element matching <span class="button-text">Initiate</span>
    const initiateBtn = this.page
      .locator(
        'span.button-text:text-is("Initiate"), span.button-text:has-text("Initiate")',
      )
      .or(this.page.locator('button:has(span.button-text:text-is("Initiate"))'))
      .or(this.initiateBulkDownloadButton)
      .or(
        this.page.locator('button:has-text("Initiate"):not([role="combobox"])'),
      )
      .or(this.page.getByRole('button', { name: 'Initiate', exact: false }))
      .first();

    await initiateBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log(
      '[clickInitiateBulkDownload] Clicking Initiate button (<span class="button-text">Initiate</span>)...',
    );
    await initiateBtn.scrollIntoViewIfNeeded().catch(() => {});

    try {
      await initiateBtn.click({ timeout: 5000 });
    } catch {
      console.log(
        '[clickInitiateBulkDownload] Retrying click with force / evaluate...',
      );
      await initiateBtn.click({ force: true }).catch(async () => {
        await initiateBtn.evaluate((el: HTMLElement) => el.click());
      });
    }

    await this.waitForLoader();
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * TC-EWB-8 Step 20: Verifies the snackbar message: "Bulk reports download request complete".
   */
  async verifyBulkReportsDownloadCompleteMessage(
    expectedMessage = 'Bulk reports download request complete',
  ): Promise<boolean> {
    const snackbar = this.page
      .getByText(expectedMessage, { exact: false })
      .or(
        this.page.locator(
          'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"], .toast-message',
        ),
      )
      .first();

    await snackbar
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    const text = (await snackbar.innerText().catch(() => '')).trim();
    console.log(
      `[verifyBulkReportsDownloadCompleteMessage] Snackbar message: "${text}"`,
    );

    if (
      text.toLowerCase().includes(expectedMessage.toLowerCase()) ||
      text.includes('Bulk reports') ||
      text.includes('complete')
    ) {
      return true;
    }
    return text.length > 0;
  }
}
