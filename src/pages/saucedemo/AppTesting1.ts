import { type Page, type Locator, expect } from '@playwright/test';
import { OutwardEWayBills } from './OutwardEWayBills.js';
import { env } from '../../config/env.js';
import { generateRandomAlphanumeric } from '../../utils/excelDataDriver.js';
import * as path from 'node:path';
import * as fs from 'node:fs';

/**
 * Page Object Model for the AppTesting1 Manual Transformation workflow.
 * Extends OutwardEWayBills to reuse ERP org/tenant navigation, app launch,
 * and loader synchronization without altering existing page objects.
 */
export class AppTesting1 extends OutwardEWayBills {
  readonly newProcessButton: Locator;
  readonly manualOptionButton: Locator;
  readonly preCaptureDialogHeading: Locator;
  readonly initiateTransactionButton: Locator;
  readonly editPrimaryEntityIcon: Locator;
  readonly editPrimaryEntityDialog: Locator;
  readonly addNewButton: Locator;
  readonly addNewDialog: Locator;
  readonly attachFileIcon: Locator;
  readonly txtAreaEditor: Locator;
  readonly passwordFieldInput: Locator;
  readonly saveChangesButton: Locator;

  constructor(page: Page) {
    super(page);

    this.newProcessButton = page
      .getByRole('button', { name: 'NEW', exact: true })
      .or(page.getByRole('button', { name: 'New Process', exact: false }))
      .or(
        page.locator(
          'button:has-text("NEW"), button:has-text("New Process"), button[title="New Process"], #newProcessBtn',
        ),
      )
      .first();

    this.manualOptionButton = page
      .getByRole('button', { name: 'Manual', exact: false })
      .or(page.getByRole('menuitem', { name: 'Manual', exact: false }))
      .or(
        page.locator(
          'xpath=//*[normalize-space(text())="Manual" or contains(text(),"Manual")]',
        ),
      )
      .or(
        page.locator(
          'button:has-text("Manual"), span.button-text:has-text("Manual"), [role="menuitem"]:has-text("Manual")',
        ),
      )
      .first();

    this.preCaptureDialogHeading = page
      .getByText('Define Pre-Capture Attributes', { exact: false })
      .or(page.locator('input[title="prexcap"]'))
      .first();

    this.initiateTransactionButton = page
      .locator('button:has(span.button-text:text-is("initiate transaction"))')
      .or(
        page.getByRole('button', {
          name: 'initiate transaction',
          exact: true,
        }),
      )
      .or(page.locator('span.button-text:text-is("initiate transaction")'))
      .first();

    this.editPrimaryEntityIcon = page
      .locator('span.entityEditIcon[title="Edit"]')
      .or(page.locator('span.entityEditIcon'))
      .or(page.locator('button:has(span.entityEditIcon)'))
      .first();

    this.editPrimaryEntityDialog = page
      .getByRole('dialog')
      .filter({ hasText: 'Edit Primary entity' })
      .first();

    this.addNewButton = page
      .locator('button')
      .filter({ hasText: /Add New/ })
      .first();

    this.addNewDialog = page
      .getByRole('dialog')
      .filter({ hasText: 'Save Changes' })
      .filter({ hasNotText: 'Edit Primary entity' })
      .first();

    this.attachFileIcon = this.editPrimaryEntityDialog
      .locator('mat-icon[title="Attach File"]')
      .or(
        this.editPrimaryEntityDialog.locator('mat-icon:text-is("attach_file")'),
      )
      .first();

    this.txtAreaEditor = this.editPrimaryEntityDialog
      .locator('div.angular-editor-textarea[contenteditable="true"]')
      .or(
        this.editPrimaryEntityDialog.locator(
          '[contenteditable="true"][title="txtarea"]',
        ),
      )
      .first();

    this.passwordFieldInput = this.editPrimaryEntityDialog
      .locator('input[type="password"]')
      .or(this.editPrimaryEntityDialog.locator('input[title="Test@12345"]'))
      .first();

    this.saveChangesButton = this.editPrimaryEntityDialog
      .locator('button[jf-ext-button-ct="save changes"]')
      .or(
        this.editPrimaryEntityDialog.locator(
          'button.btn-save:has-text("Save Changes")',
        ),
      )
      .or(
        this.editPrimaryEntityDialog.getByRole('button', {
          name: 'Save Changes',
          exact: true,
        }),
      )
      .first();
  }

  /**
   * Clicks the New Process button, selects the Manual option, and verifies
   * that the Define Pre-Capture Attributes dialog/screen becomes visible.
   */
  async definePreCaptureAttributes(): Promise<boolean> {
    await this.waitForLoader();
    await this.page.waitForLoadState('domcontentloaded');

    if (
      await this.newProcessButton
        .isVisible({ timeout: 3000 })
        .catch(() => false)
    ) {
      await this.newProcessButton.click();
      await this.waitForLoader();
    }

    await this.manualOptionButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.manualOptionButton.click();
    await this.waitForLoader();

    await this.preCaptureDialogHeading.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    return this.preCaptureDialogHeading.isVisible();
  }

  /**
   * Resolves a pre-capture input field by exact/anchored label, placeholder,
   * formcontrolname, name, or id to prevent prefix collisions (e.g. Businesskey vs Businesskey11).
   */
  private resolvePreCaptureInput(fieldName: string): Locator {
    const escaped = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^\\s*${escaped}\\s*\\*?\\s*$`, 'i');

    return this.page
      .locator(`input[title="${fieldName}"], textarea[title="${fieldName}"]`)
      .or(this.page.getByRole('textbox', { name: exactRegex }))
      .or(this.page.getByLabel(exactRegex))
      .or(this.page.getByPlaceholder(exactRegex))
      .or(
        this.page
          .locator('mat-form-field, .form-group, .mat-mdc-form-field')
          .filter({
            has: this.page
              .locator('mat-label, label, span')
              .filter({ hasText: exactRegex }),
          })
          .locator('input, textarea'),
      )
      .or(
        this.page.locator(
          `input[name="${fieldName}" i], input[formcontrolname="${fieldName}" i], input[id="${fieldName}" i], input[placeholder="${fieldName}" i], input[data-placeholder="${fieldName}" i], textarea[name="${fieldName}" i], textarea[formcontrolname="${fieldName}" i]`,
        ),
      )
      .first();
  }

  /**
   * Fills a pre-capture input field and verifies the entered value is retained.
   */
  private async fillPreCaptureField(
    fieldName: string,
    value: string,
  ): Promise<string> {
    const input = this.resolvePreCaptureInput(fieldName);
    await input.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await input.click();
    await input.fill(value);
    await expect(input).toHaveValue(value);
    await input.press('Tab');
    return value;
  }

  /**
   * Generates a random value (unless provided) and enters it into the prexcap field.
   */
  async enterPrexcapValue(
    value = `prexcap_${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    return this.fillPreCaptureField('prexcap', value);
  }

  /**
   * Generates random values (unless provided) and enters them into Businesskey and Businesskey11.
   */
  async enterBusinessKeys(
    businessKey = `BK_${generateRandomAlphanumeric(8)}`,
    businessKey11 = `BK11_${generateRandomAlphanumeric(8)}`,
  ): Promise<{ businessKey: string; businessKey11: string }> {
    const filledKey = await this.fillPreCaptureField(
      'Businesskey',
      businessKey,
    );
    const filledKey11 = await this.fillPreCaptureField(
      'Businesskey11',
      businessKey11,
    );
    return { businessKey: filledKey, businessKey11: filledKey11 };
  }

  /**
   * Waits for the Initiate Transaction button to become visible and enabled,
   * clicks <span class="button-text">initiate transaction</span>, and verifies
   * the Create New Transaction panel closes or a notification appears.
   */
  override async clickInitiateTransaction(): Promise<boolean> {
    const initiateTextSpan = this.page
      .locator('span.button-text:text-is("initiate transaction")')
      .or(
        this.page.locator('span.button-text:has-text("initiate transaction")'),
      )
      .first();

    await this.initiateTransactionButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await expect(this.initiateTransactionButton).toBeEnabled({
      timeout: env.defaultTimeout,
    });

    await this.initiateTransactionButton
      .scrollIntoViewIfNeeded()
      .catch(() => {});

    const clickTarget = (await initiateTextSpan.isVisible().catch(() => false))
      ? initiateTextSpan
      : this.initiateTransactionButton;

    await clickTarget.click();

    const createPanel = this.page
      .getByText('Create New Transaction', { exact: true })
      .first();
    const proceedExistingBtn = this.page
      .getByRole('button', {
        name: 'Proceed to existing process',
        exact: false,
      })
      .first();

    // Wait for either the Create panel to close or a duplicate-key alert dialog to appear
    await Promise.race([
      createPanel
        .waitFor({ state: 'hidden', timeout: env.navigationTimeout })
        .catch(() => {}),
      proceedExistingBtn
        .waitFor({ state: 'visible', timeout: env.navigationTimeout })
        .catch(() => {}),
    ]);

    if (await proceedExistingBtn.isVisible().catch(() => false)) {
      await proceedExistingBtn.click();
    }

    await this.waitForLoader();

    const closed = await createPanel
      .waitFor({ state: 'hidden', timeout: env.navigationTimeout })
      .then(() => true)
      .catch(() => false);

    if (closed) {
      await this.waitForLoader();
      return true;
    }

    const snackbarVisible = await this.page
      .locator(
        'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"]',
      )
      .first()
      .isVisible()
      .catch(() => false);

    return snackbarVisible;
  }

  /**
   * Clicks the edit icon (<span class="material-icons entityEditIcon" title="Edit">)
   * in the Primary Entity section.
   */
  async clickEditPrimaryEntity(): Promise<boolean> {
    await this.waitForLoader();
    await this.editPrimaryEntityIcon.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.editPrimaryEntityIcon.scrollIntoViewIfNeeded().catch(() => {});
    await this.editPrimaryEntityIcon.click();
    await this.waitForLoader();
    await this.saveChangesButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return this.saveChangesButton.isVisible();
  }

  /**
   * Enters the specified numeric value (default: '456788.98') into DoubleField.
   */
  async enterDoubleFieldValue(value = '456788.98'): Promise<string> {
    return this.fillPreCaptureField('doublefield', value);
  }

  /**
   * Clicks the attachment icon (<mat-icon title="Attach File">attach_file</mat-icon>),
   * uploads a valid .pdf/.xml file in the Upload File dialog, clicks Upload, and closes the dialog.
   */
  async attachFileInPrimaryEntity(fileNameOrPath?: string): Promise<boolean> {
    let uploadPayload:
      string | { name: string; mimeType: string; buffer: Buffer };

    if (fileNameOrPath) {
      const resolvedPath = path.isAbsolute(fileNameOrPath)
        ? fileNameOrPath
        : path.resolve(process.cwd(), 'src/data/testData', fileNameOrPath);

      if (!fs.existsSync(resolvedPath)) {
        throw new Error(
          `[AppTesting1] Attachment file not found at: ${resolvedPath}`,
        );
      }
      uploadPayload = resolvedPath;
    } else {
      uploadPayload = {
        name: `attachment_${generateRandomAlphanumeric(6)}.xml`,
        mimeType: 'application/xml',
        buffer: Buffer.from(
          '<?xml version="1.0" encoding="UTF-8"?><attachment><status>ok</status></attachment>',
          'utf-8',
        ),
      };
    }

    await this.attachFileIcon.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.attachFileIcon.scrollIntoViewIfNeeded().catch(() => {});
    await this.attachFileIcon.click();

    const uploadDialog = this.page
      .getByRole('dialog', { name: 'Upload File' })
      .first();

    const isUploadDialogOpen = await uploadDialog
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    if (isUploadDialogOpen) {
      const fileInput = uploadDialog.locator('input[type="file"]').first();
      if ((await fileInput.count()) > 0) {
        await fileInput.setInputFiles(uploadPayload);
      } else if (typeof uploadPayload === 'string') {
        const browseBtn = uploadDialog
          .getByRole('button', { name: 'Browse', exact: false })
          .first();
        const [fileChooser] = await Promise.all([
          this.page.waitForEvent('filechooser', {
            timeout: env.defaultTimeout,
          }),
          browseBtn.click(),
        ]);
        await fileChooser.setFiles(uploadPayload);
      }

      const uploadBtn = uploadDialog
        .getByRole('button', { name: 'Upload', exact: true })
        .first();
      await expect(uploadBtn).toBeEnabled({ timeout: env.defaultTimeout });
      await uploadBtn.click();
      await this.waitForLoader();

      const closeIcon = uploadDialog
        .locator('mat-icon:text-is("close"), span:text-is("close")')
        .or(uploadDialog.getByText('close', { exact: true }))
        .first();
      if (await closeIcon.isVisible({ timeout: 2000 }).catch(() => false)) {
        await closeIcon.click();
        await uploadDialog
          .waitFor({ state: 'hidden', timeout: env.defaultTimeout })
          .catch(() => {});
      }
    } else {
      const fileInput = this.page.locator('input[type="file"]').first();
      await fileInput.waitFor({
        state: 'attached',
        timeout: env.defaultTimeout,
      });
      await fileInput.setInputFiles(uploadPayload);
    }

    await this.waitForLoader();
    return true;
  }

  /**
   * Generates random data (unless provided) and enters it into the
   * contenteditable txtarea (<div class="angular-editor-textarea" title="txtarea">).
   */
  async enterTxtAreaRandomData(
    value = `Txt_${generateRandomAlphanumeric(10)}`,
  ): Promise<string> {
    await this.txtAreaEditor.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.txtAreaEditor.scrollIntoViewIfNeeded().catch(() => {});
    await this.txtAreaEditor.click();
    await this.txtAreaEditor.fill(value);
    await expect(this.txtAreaEditor).toContainText(value);
    await this.txtAreaEditor.press('Tab');
    return value;
  }

  /**
   * Opens a combobox inside Edit Primary entity by accessible name (with mat-select index fallback)
   * and selects the matching option text inside .cdk-overlay-pane.
   */
  private async selectPrimaryEntityDropdownOption(
    fieldName: string,
    optionText: string,
    fallbackIndex: number,
  ): Promise<boolean> {
    const escapedOpt = optionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactOptionRegex = new RegExp(`^\\s*${escapedOpt}\\s*$`);

    const trigger = this.editPrimaryEntityDialog
      .getByRole('combobox', { name: fieldName, exact: false })
      .or(this.editPrimaryEntityDialog.locator('mat-select').nth(fallbackIndex))
      .first();

    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const overlayPane = this.page.locator('.cdk-overlay-pane').last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const option = overlayPane
      .locator('mat-option, [role="option"], [role="menuitem"], span')
      .filter({ hasText: exactOptionRegex })
      .first();

    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.click();

    // Dismiss overlay backdrop if the dropdown stayed open
    if (await overlayPane.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await overlayPane
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    await this.waitForLoader();
    return true;
  }

  /**
   * Step 5: Selects a value (default: '2014') from the radio dropdown menu.
   */
  async selectDropdownMenuValue(value = '2014'): Promise<boolean> {
    return this.selectPrimaryEntityDropdownOption('radio', value, 0);
  }

  /**
   * Step 6: Opens the checkbx dropdown if needed and selects checkbox label (default: '2014').
   */
  async selectCheckboxByLabel(labelText = '2014'): Promise<boolean> {
    const escaped = labelText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^\\s*${escaped}\\s*$`);

    const checkboxLabel = this.page
      .locator('label.mdc-label')
      .filter({
        has: this.page
          .locator('span.checkboxLabel')
          .filter({ hasText: exactRegex }),
      })
      .or(this.page.locator('mat-checkbox').filter({ hasText: exactRegex }))
      .first();

    if (
      !(await checkboxLabel.isVisible({ timeout: 1000 }).catch(() => false))
    ) {
      const checkbxBtn = this.editPrimaryEntityDialog
        .getByRole('button', { name: /checkbx/i })
        .first();
      await checkbxBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      await checkbxBtn.click();
    }

    await checkboxLabel.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await checkboxLabel.scrollIntoViewIfNeeded().catch(() => {});

    const forAttr = await checkboxLabel.getAttribute('for').catch(() => null);
    const inputEl = forAttr
      ? this.page.locator(`#${forAttr}`)
      : checkboxLabel.locator('input[type="checkbox"]').first();

    const alreadyChecked = await inputEl.isChecked().catch(() => false);
    if (!alreadyChecked) {
      await checkboxLabel.click();
    }

    if (await inputEl.count().then((c) => c > 0)) {
      await expect(inputEl).toBeChecked();
    }

    // Dismiss the checkbx menu backdrop so subsequent dropdowns/inputs are not intercepted
    const backdrop = this.page.locator('.cdk-overlay-backdrop').first();
    if (await backdrop.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await backdrop
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    return true;
  }

  /**
   * Step 7: Selects a value (default: '2014') from the year dropdown.
   */
  async selectDropdownOption(value = '2014'): Promise<boolean> {
    return this.selectPrimaryEntityDropdownOption('year', value, 1);
  }

  /**
   * Step 8: Generates random data (unless provided) and enters it into the password field.
   */
  async enterPasswordRandomData(
    value = `Pwd@${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    await this.passwordFieldInput.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.passwordFieldInput.scrollIntoViewIfNeeded().catch(() => {});
    await this.passwordFieldInput.click();
    await this.passwordFieldInput.fill(value);
    await expect(this.passwordFieldInput).toHaveValue(value);
    await this.passwordFieldInput.press('Tab');
    return value;
  }

  /**
   * Step 9: Clicks the Save Changes button and waits for completion.
   */
  async clickSaveChanges(): Promise<boolean> {
    await this.saveChangesButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await expect(this.saveChangesButton).toBeEnabled({
      timeout: env.defaultTimeout,
    });
    await this.saveChangesButton.scrollIntoViewIfNeeded().catch(() => {});
    await this.saveChangesButton.click();
    await this.waitForLoader();
    await this.editPrimaryEntityDialog
      .waitFor({ state: 'hidden', timeout: env.navigationTimeout })
      .catch(() => {});
    return true;
  }

  // ==========================================
  // TC-EWB-03: Add New Records Helpers
  // ==========================================

  /**
   * Generates a valid single-entry stored PKZIP buffer in memory for ZIP upload tests.
   */
  private createMinimalZipBuffer(
    entryName = `payload_${generateRandomAlphanumeric(6)}.txt`,
    content = 'AppTesting1 ZIP attachment payload',
  ): Buffer {
    const nameBuf = Buffer.from(entryName, 'utf-8');
    const dataBuf = Buffer.from(content, 'utf-8');

    // Standard CRC-32 calculation
    let crc = 0xffffffff;
    for (const byte of dataBuf) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    crc = (crc ^ 0xffffffff) >>> 0;

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed
    localHeader.writeUInt16LE(0, 6); // Flags
    localHeader.writeUInt16LE(0, 8); // Compression: stored (0)
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18); // Compressed size
    localHeader.writeUInt32LE(dataBuf.length, 22); // Uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field len
    nameBuf.copy(localHeader, 30);

    const centralOffset = localHeader.length + dataBuf.length;
    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(0, 42); // Local header offset
    nameBuf.copy(centralHeader, 46);

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(1, 8);
    eocd.writeUInt16LE(1, 10);
    eocd.writeUInt32LE(centralHeader.length, 12);
    eocd.writeUInt32LE(centralOffset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([localHeader, dataBuf, centralHeader, eocd]);
  }

  /**
   * Completes the Upload File modal upload flow for an in-memory or disk payload.
   */
  private async uploadInDialog(
    trigger: Locator,
    uploadPayload: string | { name: string; mimeType: string; buffer: Buffer },
    expectedFileName?: string,
  ): Promise<boolean> {
    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const uploadDialog = this.page
      .getByRole('dialog', { name: 'Upload File' })
      .first();

    const isUploadDialogOpen = await uploadDialog
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    let verified = true;

    if (isUploadDialogOpen) {
      const fileInput = uploadDialog.locator('input[type="file"]').first();
      if ((await fileInput.count()) > 0) {
        await fileInput.setInputFiles(uploadPayload);
      } else if (typeof uploadPayload === 'string') {
        const browseBtn = uploadDialog
          .getByRole('button', { name: 'Browse', exact: false })
          .first();
        const [fileChooser] = await Promise.all([
          this.page.waitForEvent('filechooser', {
            timeout: env.defaultTimeout,
          }),
          browseBtn.click(),
        ]);
        await fileChooser.setFiles(uploadPayload);
      }

      const uploadBtn = uploadDialog
        .getByRole('button', { name: 'Upload', exact: true })
        .first();
      await expect(uploadBtn).toBeEnabled({ timeout: env.defaultTimeout });
      await uploadBtn.click();
      await this.waitForLoader();

      if (expectedFileName) {
        const uploadedEntry = uploadDialog
          .getByText(expectedFileName, { exact: false })
          .first();
        await uploadedEntry.waitFor({
          state: 'visible',
          timeout: env.defaultTimeout,
        });
        verified = await uploadedEntry.isVisible();
      }

      const closeIcon = uploadDialog
        .locator('mat-icon:text-is("close"), span:text-is("close")')
        .or(uploadDialog.getByText('close', { exact: true }))
        .first();
      if (await closeIcon.isVisible({ timeout: 2000 }).catch(() => false)) {
        await closeIcon.click();
        await uploadDialog
          .waitFor({ state: 'hidden', timeout: env.defaultTimeout })
          .catch(() => {});
      }
    } else {
      const fileInput = this.page.locator('input[type="file"]').first();
      await fileInput.waitFor({
        state: 'attached',
        timeout: env.defaultTimeout,
      });
      await fileInput.setInputFiles(uploadPayload);
    }

    await this.waitForLoader();
    return verified;
  }

  /**
   * Clicks the Add New button in the Information section and waits for the modal.
   */
  async clickAddNewRecord(): Promise<boolean> {
    await this.waitForLoader();
    await this.addNewButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await this.addNewButton.scrollIntoViewIfNeeded().catch(() => {});
    await this.addNewButton.click();
    await this.waitForLoader();
    await this.addNewDialog.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return this.addNewDialog.isVisible();
  }

  /**
   * Resolves a field input inside the Add New dialog and fills it with value.
   */
  private async fillAddNewInput(
    fieldName: string,
    value: string,
  ): Promise<string> {
    const escaped = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^\\s*${escaped}\\s*\\*?\\s*$`, 'i');

    const input = this.addNewDialog
      .locator(
        `input[title="${fieldName}" i], textarea[title="${fieldName}" i]`,
      )
      .or(this.addNewDialog.getByRole('textbox', { name: exactRegex }))
      .or(this.addNewDialog.getByLabel(exactRegex))
      .or(
        this.addNewDialog
          .locator('mat-form-field, .form-group, .mat-mdc-form-field')
          .filter({
            has: this.addNewDialog
              .locator('mat-label, label, span')
              .filter({ hasText: exactRegex }),
          })
          .locator('input, textarea'),
      )
      .first();

    await input.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.click();
    await input.fill(value);
    await expect(input).toHaveValue(value);
    await input.press('Tab');
    return value;
  }

  /**
   * Step 1 (TC-EWB-03): Enters random text in TEXTBX1.
   */
  async enterTextBox1(
    value = `TB1_${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    return this.fillAddNewInput('textbx1', value);
  }

  /**
   * Step 2 (TC-EWB-03): Enters numeric value in TEXTBX2.
   */
  async enterTextBox2(value = '3553'): Promise<string> {
    return this.fillAddNewInput('textbx2', value);
  }

  /**
   * Shared helper to fill either the first (index 0) or second (index 1) textarea2 field.
   */
  private async fillAddNewTextArea2(
    index: number,
    value: string,
  ): Promise<string> {
    const richEditors = this.addNewDialog.locator(
      'div.angular-editor-textarea[contenteditable="true"]',
    );
    const plainTextareas = this.addNewDialog.locator(
      'textarea[title*="textarea2" i], input[title*="textarea2" i], textarea',
    );

    const richCount = await richEditors.count();
    let target: Locator;
    let isContentEditable = false;

    if (richCount > index) {
      target = richEditors.nth(index);
      isContentEditable = true;
    } else if ((await plainTextareas.count()) > index) {
      target = plainTextareas.nth(index);
    } else {
      target = this.addNewDialog
        .locator(
          'textarea, div.angular-editor-textarea[contenteditable="true"]',
        )
        .nth(index);
      isContentEditable =
        (await target.getAttribute('contenteditable').catch(() => null)) ===
        'true';
    }

    await target.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await target.scrollIntoViewIfNeeded().catch(() => {});
    await target.click();
    await target.fill(value);

    if (isContentEditable) {
      await expect(target).toContainText(value);
    } else {
      const tagName = await target
        .evaluate((el) => el.tagName.toLowerCase())
        .catch(() => 'textarea');
      if (tagName === 'div') {
        await expect(target).toContainText(value);
      } else {
        await expect(target).toHaveValue(value);
      }
    }

    await target.press('Tab');
    return value;
  }

  /**
   * Step 3 (TC-EWB-03): Enters random text in the first textarea2 field.
   */
  async enterFirstTextArea2(
    value = `TA1_${generateRandomAlphanumeric(10)}`,
  ): Promise<string> {
    return this.fillAddNewTextArea2(0, value);
  }

  /**
   * Step 4 (TC-EWB-03): Enters random multiline description in the second textarea2 field.
   */
  async enterSecondTextArea2(
    value = `TA2_${generateRandomAlphanumeric(8)}\nDesc_${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    return this.fillAddNewTextArea2(1, value);
  }

  /**
   * Step 5 (TC-EWB-03): Selects year (default: '2014') from YEAR1 dropdown and verifies.
   */
  async selectYear1Dropdown(value = '2014'): Promise<boolean> {
    const escapedOpt = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactOptionRegex = new RegExp(`^\\s*${escapedOpt}\\s*$`);

    const trigger = this.addNewDialog
      .getByRole('combobox', { name: /year1/i })
      .or(this.addNewDialog.locator('mat-select').first())
      .first();

    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const overlayPane = this.page
      .locator('.cdk-overlay-pane')
      .filter({
        has: this.page.locator('[role="listbox"], .mat-mdc-select-panel'),
      })
      .last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const option = overlayPane
      .locator('mat-option, [role="option"], span')
      .filter({ hasText: exactOptionRegex })
      .first();

    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.click();
    await overlayPane
      .waitFor({ state: 'hidden', timeout: 3000 })
      .catch(() => {});

    if (await overlayPane.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await overlayPane
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    await expect(trigger).toContainText(value);
    return true;
  }

  /**
   * Step 6 (TC-EWB-03): Selects radio1 option ('YES' or 'NO') and verifies single selection.
   */
  async selectRadio1Option(optionText = 'YES'): Promise<boolean> {
    const escaped = optionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^\\s*${escaped}\\s*$`, 'i');

    const radioGroup = this.addNewDialog
      .locator('.booleanFieldContainer, mat-radio-group, [role="radiogroup"]')
      .first();

    if (await radioGroup.isVisible({ timeout: 2000 }).catch(() => false)) {
      const targetRadio = radioGroup
        .getByRole('radio', { name: exactRegex })
        .or(
          radioGroup
            .locator('mat-radio-button')
            .filter({ hasText: exactRegex })
            .locator('input[type="radio"]'),
        )
        .first();
      const radioLabel = radioGroup
        .locator('mat-radio-button, label')
        .filter({ hasText: exactRegex })
        .first();

      await radioLabel.scrollIntoViewIfNeeded().catch(() => {});
      await radioLabel.click();
      await expect(targetRadio).toBeChecked();

      const otherText = optionText.toUpperCase() === 'YES' ? 'NO' : 'YES';
      const otherRadio = radioGroup
        .getByRole('radio', { name: new RegExp(`^\\s*${otherText}\\s*$`, 'i') })
        .or(
          radioGroup
            .locator('mat-radio-button')
            .filter({
              hasText: new RegExp(`^\\s*${otherText}\\s*$`, 'i'),
            })
            .locator('input[type="radio"]'),
        )
        .first();
      if ((await otherRadio.count()) > 0) {
        await expect(otherRadio).not.toBeChecked();
      }
      return true;
    }

    // Fallback if radio1 is rendered as a combobox/select in this app
    const radioCombo = this.addNewDialog
      .getByRole('combobox', { name: /radio1/i })
      .first();
    await radioCombo.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await radioCombo.click();

    const overlayPane = this.page
      .locator('.cdk-overlay-pane')
      .filter({
        has: this.page.locator('[role="listbox"], .mat-mdc-select-panel'),
      })
      .last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    const option = overlayPane
      .locator('mat-option, [role="option"], span')
      .filter({ hasText: exactRegex })
      .first();
    await option.click();
    await expect(radioCombo).toContainText(exactRegex);
    return true;
  }

  /**
   * Step 7 (TC-EWB-03): Opens checkbx1 dropdown, selects option ('YES'), and verifies.
   */
  async selectCheckbx1Option(optionText = 'YES'): Promise<boolean> {
    const escaped = optionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^\\s*${escaped}\\s*$`, 'i');

    const checkbxBtn = this.addNewDialog
      .locator('material-menu-button button')
      .filter({ hasText: /checkbx1/i })
      .or(this.addNewDialog.getByRole('button', { name: /checkbx1/i }))
      .or(this.addNewDialog.getByRole('combobox', { name: /checkbx1/i }))
      .first();

    if (await checkbxBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await checkbxBtn.scrollIntoViewIfNeeded().catch(() => {});
      await checkbxBtn.click();
    }

    const menuPanel = this.page
      .locator('.cdk-overlay-pane')
      .filter({ has: this.page.locator('.mat-mdc-menu-panel') })
      .last();

    const checkboxLabel = menuPanel
      .locator('label.mdc-label')
      .filter({
        has: menuPanel
          .locator('span.checkboxLabel')
          .filter({ hasText: exactRegex }),
      })
      .or(menuPanel.locator('mat-checkbox').filter({ hasText: exactRegex }))
      .or(
        menuPanel
          .locator('mat-option, [role="option"], span')
          .filter({ hasText: exactRegex }),
      )
      .first();

    await checkboxLabel.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await checkboxLabel.scrollIntoViewIfNeeded().catch(() => {});

    const forAttr = await checkboxLabel.getAttribute('for').catch(() => null);
    const inputEl = forAttr
      ? menuPanel.locator(`#${forAttr}`)
      : checkboxLabel.locator('input[type="checkbox"]').first();

    const alreadyChecked = await inputEl.isChecked().catch(() => false);
    if (!alreadyChecked) {
      await checkboxLabel.click();
    }

    if ((await inputEl.count()) > 0) {
      await expect(inputEl).toBeChecked();
    }

    if (await menuPanel.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await menuPanel
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    return true;
  }

  /**
   * Step 8 (TC-EWB-03): Enters random password in PASSWORD1 (passwrsd1) and toggles eye icon if present.
   */
  async enterPassword1AndToggleVisibility(
    value = `Pwd@${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    const pwdField = this.addNewDialog
      .locator('mat-form-field, .mat-mdc-form-field, .form-group')
      .filter({
        has: this.addNewDialog.locator('input[type="password"]'),
      })
      .first();

    const pwdInput = this.addNewDialog
      .locator(
        'input[type="password"][title="passwrsd1" i], input[type="password"]',
      )
      .first();
    await pwdInput.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await pwdInput.scrollIntoViewIfNeeded().catch(() => {});
    await pwdInput.click();
    await pwdInput.fill(value);
    await expect(pwdInput).toHaveValue(value);

    const eyeIcon = pwdField
      .locator(
        'mat-icon:text-is("visibility"), mat-icon:text-is("visibility_off"), button:has(mat-icon), i[class*="eye"]',
      )
      .first();

    if (await eyeIcon.isVisible({ timeout: 2000 }).catch(() => false)) {
      await eyeIcon.click();
      const revealedInput = pwdField.locator('input').first();
      await expect(revealedInput).toHaveAttribute('type', 'text');

      await eyeIcon.click();
      await expect(revealedInput).toHaveAttribute('type', 'password');
    }

    return value;
  }

  /**
   * Steps 9 & 10 (TC-EWB-03): Uploads an XML or ZIP file for attchmnt2 / zipattachment
   * and verifies the uploaded file appears in the Upload File table.
   */
  async attachFileToAddNewField(
    fieldLabel: string,
    fileType: 'xml' | 'zip',
  ): Promise<boolean> {
    const escaped = fieldLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const labelRegex = new RegExp(escaped, 'i');

    const fieldRow = this.addNewDialog
      .locator('.entityFieldContainer')
      .filter({ hasText: labelRegex })
      .first();

    const attachTrigger = fieldRow
      .locator('mat-icon[title="Attach File"], mat-icon:text-is("attach_file")')
      .first();

    const fileName =
      fileType === 'zip'
        ? `attachment_${generateRandomAlphanumeric(6)}.zip`
        : `attachment_${generateRandomAlphanumeric(6)}.xml`;

    const payload =
      fileType === 'zip'
        ? {
            name: fileName,
            mimeType: 'application/zip',
            buffer: this.createMinimalZipBuffer(),
          }
        : {
            name: fileName,
            mimeType: 'application/xml',
            buffer: Buffer.from(
              '<?xml version="1.0" encoding="UTF-8"?><attachment><status>ok</status></attachment>',
              'utf-8',
            ),
          };

    return this.uploadInDialog(attachTrigger, payload, fileName);
  }

  /**
   * Fills all visible inputs in the given locator with random numeric strings
   * and verifies each value is retained.
   */
  private async fillGridInputGroup(inputs: Locator): Promise<void> {
    await inputs
      .first()
      .waitFor({ state: 'visible', timeout: env.defaultTimeout });
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const cellInput = inputs.nth(i);
      if (await cellInput.isVisible().catch(() => false)) {
        const val = String(Math.floor(100 + Math.random() * 9000));
        await cellInput.fill(val);
        await expect(cellInput).toHaveValue(val);
        await cellInput.press('Tab');
      }
    }
  }

  /**
   * Steps 8 & 9 (TC-EWB-03): Opens taxgrd / grid123 grid dialog via Open Grid View,
   * enters random numeric data, verifies cell values, and clicks Save.
   */
  async fillAndSaveGridField(
    fieldLabel: string,
    fieldTitles?: readonly string[],
  ): Promise<boolean> {
    const escaped = fieldLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const labelRegex = new RegExp(escaped, 'i');

    const gridRow = this.addNewDialog
      .locator('.entityFieldContainer')
      .filter({ hasText: labelRegex })
      .first();

    const gridTrigger = gridRow
      .locator(
        'mat-icon[title="Open Grid View"], mat-icon:text-is("grid_on"), mat-icon, button, img',
      )
      .first();

    await gridTrigger.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await gridTrigger.scrollIntoViewIfNeeded().catch(() => {});
    await gridTrigger.click();
    await this.waitForLoader();

    const gridDialog = this.page
      .getByRole('dialog')
      .filter({ hasText: labelRegex })
      .filter({ hasNotText: 'Save Changes' })
      .last();
    await gridDialog.waitFor({ state: 'visible', timeout: env.defaultTimeout });

    const editableInputs = gridDialog.locator(
      'input:not([disabled]):not([readonly]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"])',
    );

    if ((await editableInputs.count()) === 0) {
      const addRowBtn = gridDialog
        .getByRole('button', { name: /add/i })
        .or(
          gridDialog.locator('button:has-text("Add"), mat-icon:text-is("add")'),
        )
        .first();
      if (await addRowBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await addRowBtn.click();
        await this.waitForLoader();
      }
    }

    if (fieldTitles && fieldTitles.length > 0) {
      for (const title of fieldTitles) {
        await this.fillGridInputGroup(
          gridDialog.locator(`input[title="${title}"]`),
        );
      }
    } else {
      await this.fillGridInputGroup(editableInputs);
    }

    const saveGridBtn = gridDialog
      .locator('button:has(span.button-text:text-is("Save"))')
      .or(gridDialog.locator('button[title="Save"]'))
      .or(
        gridDialog.getByRole('button', {
          name: /save changes|save|submit|done/i,
        }),
      )
      .or(
        gridDialog.locator(
          'button[jf-ext-button-ct="save changes"], button.btn-save',
        ),
      )
      .first();

    await saveGridBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await saveGridBtn.click();
    await this.waitForLoader();

    // Ensure the inner grid dialog closed (returning focus to Add New dialog)
    await gridDialog
      .waitFor({ state: 'hidden', timeout: env.defaultTimeout })
      .catch(() => {});

    return true;
  }

  /**
   * Step 13 (TC-EWB-03): Clicks Save Changes on the Add New dialog and waits for closure.
   */
  async clickAddNewSaveChanges(): Promise<boolean> {
    const saveBtn = this.addNewDialog
      .locator('button[jf-ext-button-ct="save changes"]')
      .or(this.addNewDialog.locator('button.btn-save:has-text("Save Changes")'))
      .or(
        this.addNewDialog.getByRole('button', {
          name: 'Save Changes',
          exact: true,
        }),
      )
      .first();

    await saveBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await expect(saveBtn).toBeEnabled({ timeout: env.defaultTimeout });
    await saveBtn.scrollIntoViewIfNeeded().catch(() => {});
    await saveBtn.click();
    await this.waitForLoader();
    await this.addNewDialog
      .waitFor({ state: 'hidden', timeout: env.navigationTimeout })
      .catch(() => {});
    return true;
  }

  /**
   * Opens the newly saved record in the Information section for editing
   * so post-save attachment fields can be uploaded.
   */
  async openSavedRecordForEdit(): Promise<boolean> {
    await this.waitForLoader();
    const infoRegion = this.page
      .getByRole('region', { name: 'Information' })
      .first();
    const editBtn = infoRegion
      .locator('button[title="Edit"]')
      .or(infoRegion.locator('button:has-text("edit")'))
      .first();

    await editBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await editBtn.scrollIntoViewIfNeeded().catch(() => {});
    await editBtn.click();
    await this.waitForLoader();
    await this.addNewDialog.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return this.addNewDialog.isVisible();
  }

  // ==========================================
  // TC-EWB-04 & TC-EWB-4.1: Edit Data info & Sub-Info Helpers
  // ==========================================

  private getEditDataInfoDialog(): Locator {
    return this.page
      .getByRole('dialog')
      .filter({ hasText: 'Edit Data info' })
      .first();
  }

  private getSubInfoHeader(sectionName: string): Locator {
    const escaped = sectionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`, 'i') })
      .first();
  }

  /**
   * TC-EWB-04: Clicks the Edit icon on the Data info section header and waits for the Edit Data info dialog.
   */
  async clickEditDataInfo(): Promise<boolean> {
    await this.waitForLoader();
    if (await this.addNewDialog.isVisible().catch(() => false)) {
      const dismissBtn = this.addNewDialog
        .locator(
          'button.closeBtn, button.btn-cancel, button:has-text("Cancel")',
        )
        .first();
      if (await dismissBtn.isVisible().catch(() => false)) {
        await dismissBtn.click();
        await this.addNewDialog
          .waitFor({ state: 'hidden', timeout: env.defaultTimeout })
          .catch(() => {});
        await this.waitForLoader();
      }
    }

    const dataInfoHeader = this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /data info/i })
      .first();
    const editIcon = dataInfoHeader
      .locator('span.entityEditIcon[title="Edit"], [title="Edit"]')
      .first();

    await editIcon.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await editIcon.scrollIntoViewIfNeeded().catch(() => {});
    await editIcon.click();
    await this.waitForLoader();

    const dialog = this.getEditDataInfoDialog();
    await dialog.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    return dialog.isVisible();
  }

  /**
   * TC-EWB-04 Step 1: Enters a generated random value into the Data info name field.
   */
  async enterDataInfoName(
    value = `N_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    const dialog = this.getEditDataInfoDialog();
    const input = dialog
      .locator('input[title="name" i]')
      .or(dialog.getByRole('textbox', { name: /name/i }))
      .first();
    await input.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.click();
    await input.fill(value);
    await expect(input).toHaveValue(value);
    await input.press('Tab');
    return value;
  }

  /**
   * TC-EWB-04 Step 2: Selects year (default: '2014') from the YEAR3 dropdown in Edit Data info.
   */
  async selectDataInfoYear3(value = '2014'): Promise<boolean> {
    const dialog = this.getEditDataInfoDialog();
    const escapedOpt = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactOptionRegex = new RegExp(`^\\s*${escapedOpt}\\s*$`);

    const trigger = dialog
      .getByRole('combobox', { name: /year3/i })
      .or(dialog.locator('mat-select').first())
      .first();
    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const overlayPane = this.page
      .locator('.cdk-overlay-pane')
      .filter({
        has: this.page.locator('[role="listbox"], .mat-mdc-select-panel'),
      })
      .last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const option = overlayPane
      .locator('mat-option, [role="option"], span')
      .filter({ hasText: exactOptionRegex })
      .first();
    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.click();
    await overlayPane
      .waitFor({ state: 'hidden', timeout: 3000 })
      .catch(() => {});

    if (await overlayPane.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await overlayPane
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    await expect(trigger).toContainText(value);
    return true;
  }

  /**
   * TC-EWB-04 Step 3: Clicks Save Changes on the Edit Data info dialog and waits for closure.
   */
  async clickEditDataInfoSaveChanges(): Promise<boolean> {
    return this.saveEntityEditDialog(this.getEditDataInfoDialog());
  }

  /**
   * TC-EWB-4.1 Step 1: Expands the specified sub-info accordion header (e.g. 'Emp details').
   */
  async expandSubInfoSection(sectionName = 'Emp details'): Promise<boolean> {
    await this.waitForLoader();
    const header = this.getSubInfoHeader(sectionName);
    await header.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await header.scrollIntoViewIfNeeded().catch(() => {});
    if ((await header.getAttribute('aria-expanded')) !== 'true') {
      await header.click();
      await this.waitForLoader();
    }
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    return true;
  }

  /**
   * TC-EWB-4.1 Step 2: Clicks Add New inside the expanded sub-info section and waits for the modal.
   */
  async clickSubInfoAddNew(sectionName = 'Emp details'): Promise<boolean> {
    await this.waitForLoader();
    const header = this.getSubInfoHeader(sectionName);
    const panel = header.locator('..');
    const addNewBtn = panel
      .locator('button')
      .filter({ hasText: /Add New/ })
      .first();

    await addNewBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await addNewBtn.scrollIntoViewIfNeeded().catch(() => {});
    await addNewBtn.click();
    await this.waitForLoader();
    await this.addNewDialog.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return this.addNewDialog.isVisible();
  }

  /**
   * TC-EWB-4.1 Steps 3-5: Enters a generated random value into a sub-info Add New text field.
   */
  async enterSubInfoTextField(
    fieldName: string,
    value = `${fieldName.slice(0, 2)}_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  // ==========================================
  // TC-EWB-4.2: Edit Inform NonArray Helpers
  // ==========================================

  private getInformNonArrayHeader(): Locator {
    return this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /inform\s*nonarray/i })
      .first();
  }

  private getEditInformNonArrayDialog(): Locator {
    return this.page
      .getByRole('dialog')
      .filter({ hasText: 'Edit Inform NonArray' })
      .first();
  }

  private async fillInformNonArrayField(
    labelRegex: RegExp,
    value: string,
  ): Promise<string> {
    const dialog = this.getEditInformNonArrayDialog();
    const input = dialog
      .getByRole('textbox', { name: labelRegex })
      .or(dialog.getByLabel(labelRegex))
      .or(
        dialog
          .locator('mat-form-field, .mat-mdc-form-field')
          .filter({
            has: dialog
              .locator('mat-label, label')
              .filter({ hasText: labelRegex }),
          })
          .locator('input'),
      )
      .first();

    await input.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.click();
    await input.fill(value);
    await expect(input).toHaveValue(value);
    await input.press('Tab');
    return value;
  }

  /**
   * TC-EWB-4.2 Step 1: Ensures a sub Info row exists, expands it to reveal
   * INFORM NONARRAY, and expands the INFORM NONARRAY header.
   */
  async expandInformNonArraySection(): Promise<boolean> {
    await this.waitForLoader();
    const subInfoHeader = this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*sub info(\s*\(\d+\))?\s*$/i })
      .first();
    await subInfoHeader.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await subInfoHeader.scrollIntoViewIfNeeded().catch(() => {});
    if ((await subInfoHeader.getAttribute('aria-expanded')) !== 'true') {
      await subInfoHeader.click();
      await this.waitForLoader();
    }

    const subInfoPanel = subInfoHeader.locator('..');
    if ((await subInfoPanel.locator('lib-datagrid-row').count()) === 0) {
      const addNewBtn = subInfoPanel
        .locator('button')
        .filter({ hasText: /Add New/ })
        .first();
      await addNewBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      await addNewBtn.click();
      await this.waitForLoader();
      await this.addNewDialog.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });

      await this.fillAddNewInput(
        'tax',
        String(Math.floor(100 + Math.random() * 900)),
      );
      await this.fillAddNewInput(
        'tax2',
        String(Math.floor(100 + Math.random() * 900)),
      );
      await this.fillAddNewInput(
        'add tax desc',
        `D_${generateRandomAlphanumeric(5)}`,
      );
      await this.clickAddNewSaveChanges();

      await subInfoPanel
        .locator('lib-datagrid-row')
        .first()
        .waitFor({ state: 'visible', timeout: env.defaultTimeout });
    }

    const nonArrayHeader = this.getInformNonArrayHeader();
    if (
      !(await nonArrayHeader.isVisible({ timeout: 1000 }).catch(() => false))
    ) {
      const rowExpandBtn = subInfoPanel
        .locator('lib-datagrid-row lib-datagrid-cell')
        .first()
        .locator('button')
        .first();
      await rowExpandBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      await rowExpandBtn.scrollIntoViewIfNeeded().catch(() => {});
      await rowExpandBtn.click();
      await this.waitForLoader();
    }

    await nonArrayHeader.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await nonArrayHeader.scrollIntoViewIfNeeded().catch(() => {});
    if ((await nonArrayHeader.getAttribute('aria-expanded')) !== 'true') {
      await nonArrayHeader.click();
      await this.waitForLoader();
    }
    await expect(nonArrayHeader).toHaveAttribute('aria-expanded', 'true');
    return true;
  }

  /**
   * TC-EWB-4.2 Step 2: Clicks the Edit button on INFORM NONARRAY and waits for the Edit dialog.
   */
  async clickEditInformNonArray(): Promise<boolean> {
    await this.waitForLoader();
    const header = this.getInformNonArrayHeader();
    const editIcon = header
      .locator('span.entityEditIcon[title="Edit"], [title="Edit"]')
      .first();
    await editIcon.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await editIcon.scrollIntoViewIfNeeded().catch(() => {});
    await editIcon.click();
    await this.waitForLoader();

    const dialog = this.getEditInformNonArrayDialog();
    await dialog.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    return dialog.isVisible();
  }

  /**
   * TC-EWB-4.2 Step 3: Enters a random numeric value into TAX123 inside Edit Inform NonArray.
   */
  async enterInformNonArrayNumericField(
    value = String(Math.floor(100 + Math.random() * 9000)),
  ): Promise<string> {
    return this.fillInformNonArrayField(/tax123/i, value);
  }

  /**
   * TC-EWB-4.2 Step 4: Enters a random value into DESCRPTN inside Edit Inform NonArray.
   */
  async enterInformNonArrayTextField(
    value = `D_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    return this.fillInformNonArrayField(/descrptn/i, value);
  }

  /**
   * TC-EWB-4.2 Step 6: Clicks Save Changes on Edit Inform NonArray and waits for closure.
   */
  async clickEditInformNonArraySaveChanges(): Promise<boolean> {
    return this.saveEntityEditDialog(this.getEditInformNonArrayDialog());
  }

  // ==========================================
  // TC-EWB-05, TC-EWB-5.1 & TC-EWB-5.2: EMP DETAILS -> Details -> enty Helpers
  // ==========================================

  private getEmpDetailsPanel(): Locator {
    return this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*emp details(\s*\(\d+\))?\s*$/i })
      .first()
      .locator('..');
  }

  private async resolveNestedDetailsPanel(): Promise<Locator> {
    const empPanel = this.getEmpDetailsPanel();
    const withCount = empPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*details\s*\(\d+\)\s*$/i });
    if ((await withCount.count()) > 0) {
      return withCount.first().locator('..');
    }
    return empPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*details(\s*\(\d+\))?\s*$/i })
      .first()
      .locator('..');
  }

  private async getEntyPanel(): Promise<Locator> {
    const detailsPanel = await this.resolveNestedDetailsPanel();
    return detailsPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*enty(\s*\(\d+\))?\s*$/i })
      .first()
      .locator('..');
  }

  private async ensureAccordionExpanded(header: Locator): Promise<boolean> {
    await this.waitForLoader();
    await header.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await header.scrollIntoViewIfNeeded().catch(() => {});
    if ((await header.getAttribute('aria-expanded')) !== 'true') {
      await header.click();
      await this.waitForLoader();
    }
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    return true;
  }

  private async expandFirstRowInPanel(
    panel: Locator,
    childHeaderRegex: RegExp,
  ): Promise<boolean> {
    await this.waitForLoader();
    const childHeader = panel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: childHeaderRegex })
      .first();
    if (!(await childHeader.isVisible({ timeout: 1000 }).catch(() => false))) {
      const expandRowBtn = panel
        .locator('lib-datagrid-row lib-datagrid-cell')
        .first()
        .locator('button')
        .first();
      await expandRowBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      await expandRowBtn.scrollIntoViewIfNeeded().catch(() => {});
      await expandRowBtn.click();
      await this.waitForLoader();
    }
    await childHeader.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return childHeader.isVisible();
  }

  private async openAddNewInPanel(panel: Locator): Promise<boolean> {
    await this.waitForLoader();
    const addNewBtn = panel
      .locator('button')
      .filter({ hasText: /Add New/ })
      .first();
    await addNewBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await addNewBtn.scrollIntoViewIfNeeded().catch(() => {});
    await addNewBtn.click();
    await this.waitForLoader();
    await this.addNewDialog.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    return this.addNewDialog.isVisible();
  }

  /**
   * TC-EWB-05 Step 1: Expands the EMP DETAILS header (matching EMP DETAILS or EMP DETAILS(N)).
   */
  async expandEmpDetailsSection(): Promise<boolean> {
    const header = this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*emp details(\s*\(\d+\))?\s*$/i })
      .first();
    return this.ensureAccordionExpanded(header);
  }

  /**
   * TC-EWB-05 Step 2: Clicks Add New inside EMP DETAILS and waits for the Add New Record modal.
   */
  async clickEmpDetailsAddNew(): Promise<boolean> {
    return this.openAddNewInPanel(this.getEmpDetailsPanel());
  }

  /**
   * TC-EWB-5.1 Step 1: Clicks the row expansion chevron inside EMP DETAILS to reveal Details.
   */
  async expandEmpDetailsFirstRow(): Promise<boolean> {
    await this.expandEmpDetailsSection();
    return this.expandFirstRowInPanel(
      this.getEmpDetailsPanel(),
      /^\s*details(\s*\(\d+\))?\s*$/i,
    );
  }

  /**
   * TC-EWB-5.1 Step 2: Expands the nested Details header inside EMP DETAILS.
   */
  async expandNestedDetailsSection(): Promise<boolean> {
    const header = this.getEmpDetailsPanel()
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*details(\s*\(\d+\))?\s*$/i })
      .first();
    return this.ensureAccordionExpanded(header);
  }

  /**
   * TC-EWB-5.1 Step 3: Clicks Add New inside the nested Details section.
   */
  async clickNestedDetailsAddNew(): Promise<boolean> {
    return this.openAddNewInPanel(await this.resolveNestedDetailsPanel());
  }

  /**
   * TC-EWB-5.1 Steps 4-5: Enters a generated random numeric value into amout / amount2.
   */
  async enterNestedDetailsNumericField(
    fieldName: 'amout' | 'amount2',
    value = String(Math.floor(100 + Math.random() * 9000)),
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  /**
   * TC-EWB-5.1 Step 6: Selects YES/NO in the lookupvalue dropdown inside nested Details.
   */
  async selectNestedDetailsLookupValue(optionText = 'YES'): Promise<boolean> {
    const escapedOpt = optionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactOptionRegex = new RegExp(`^\\s*${escapedOpt}\\s*$`, 'i');

    const trigger = this.addNewDialog
      .getByRole('combobox', { name: /lookupvalue/i })
      .or(this.addNewDialog.locator('mat-select').first())
      .first();
    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const overlayPane = this.page
      .locator('.cdk-overlay-pane')
      .filter({
        has: this.page.locator('[role="listbox"], .mat-mdc-select-panel'),
      })
      .last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const option = overlayPane
      .locator('mat-option, [role="option"], span')
      .filter({ hasText: exactOptionRegex })
      .first();
    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.click();
    await overlayPane
      .waitFor({ state: 'hidden', timeout: 3000 })
      .catch(() => {});

    if (await overlayPane.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await overlayPane
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    await expect(trigger).toContainText(exactOptionRegex);
    return true;
  }

  /**
   * TC-EWB-5.2 Step 1: Clicks the row expansion chevron inside nested Details to reveal enty.
   * Refreshes latest transaction data if the newly saved Details row has not yet bound its sub-entity.
   */
  async expandNestedDetailsFirstRow(): Promise<boolean> {
    const entyRegex = /^\s*enty(\s*\(\d+\))?\s*$/i;
    const detailsPanel = await this.resolveNestedDetailsPanel();

    await this.waitForLoader();
    const initialEnty = detailsPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: entyRegex })
      .first();

    if (!(await initialEnty.isVisible({ timeout: 1000 }).catch(() => false))) {
      const expandRowBtn = detailsPanel
        .locator('lib-datagrid-row lib-datagrid-cell')
        .first()
        .locator('button')
        .first();
      await expandRowBtn.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      await expandRowBtn.scrollIntoViewIfNeeded().catch(() => {});
      await expandRowBtn.click();
      await this.waitForLoader();
    }

    const appearedImmediately = await initialEnty
      .waitFor({ state: 'visible', timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (appearedImmediately) {
      return true;
    }

    // Refresh transaction so newly created Details row fetches its child enty metadata
    const refreshBtn = this.refreshLatestDataButton
      .or(this.page.locator('[title="Click here to get latest data"]'))
      .first();
    await refreshBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await refreshBtn.click();
    await this.waitForLoader();

    await this.expandEmpDetailsSection();
    const empPanel = this.getEmpDetailsPanel();
    const empRows = empPanel.locator('lib-datagrid-row');
    const empRowCount = await empRows.count();
    for (let r = 0; r < empRowCount; r++) {
      await empRows
        .nth(r)
        .locator('lib-datagrid-cell')
        .first()
        .locator('button')
        .first()
        .click();
      await this.waitForLoader();
      if (
        (await empPanel
          .locator('mat-expansion-panel-header')
          .filter({ hasText: /^\s*details\s*\(\d+\)\s*$/i })
          .count()) > 0
      ) {
        break;
      }
    }

    const refreshedDetailsHeader = empPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*details\s*\(\d+\)\s*$/i })
      .first();
    await this.ensureAccordionExpanded(refreshedDetailsHeader);

    return this.expandFirstRowInPanel(
      refreshedDetailsHeader.locator('..'),
      entyRegex,
    );
  }

  /**
   * TC-EWB-5.2 Step 2: Expands the nested enty header inside Details.
   */
  async expandEntySection(): Promise<boolean> {
    const detailsPanel = await this.resolveNestedDetailsPanel();
    const header = detailsPanel
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*enty(\s*\(\d+\))?\s*$/i })
      .first();
    return this.ensureAccordionExpanded(header);
  }

  /**
   * TC-EWB-5.2 Step 3: Clicks Add New inside the nested enty section.
   */
  async clickEntyAddNew(): Promise<boolean> {
    return this.openAddNewInPanel(await this.getEntyPanel());
  }

  /**
   * TC-EWB-5.2 Step 4: Enters a generated random numeric value into salary.
   */
  async enterEntyNumericField(
    fieldName = 'salary',
    value = String(Math.floor(1000 + Math.random() * 9000)),
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  /**
   * TC-EWB-5.2 Step 5: Enters a generated random text value into dept.
   */
  async enterEntyTextField(
    fieldName = 'dept',
    value = `D_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  // ==========================================
  // TC-EWB-06 & TC-EWB-6.2: Top-Level Details -> non sub entity Helpers
  // ==========================================

  private getTopLevelDetailsHeader(): Locator {
    return this.page
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /^\s*details(\s*\(\d+\))?\s*$/i })
      .last();
  }

  private getTopLevelDetailsPanel(): Locator {
    return this.getTopLevelDetailsHeader().locator('..');
  }

  private getNonSubEntityHeader(): Locator {
    return this.getTopLevelDetailsPanel()
      .locator('mat-expansion-panel-header')
      .filter({ hasText: /non\s*sub\s*entity/i })
      .first();
  }

  private getEditNonSubEntityDialog(): Locator {
    return this.page
      .getByRole('dialog')
      .filter({ hasText: 'Edit non sub entity' })
      .first();
  }

  /**
   * TC-EWB-06 Step 1: Expands the top-level Details header.
   */
  async expandTopLevelDetailsSection(): Promise<boolean> {
    return this.ensureAccordionExpanded(this.getTopLevelDetailsHeader());
  }

  /**
   * TC-EWB-06 Step 2: Clicks Add New inside the top-level Details section.
   */
  async clickTopLevelDetailsAddNew(): Promise<boolean> {
    return this.openAddNewInPanel(this.getTopLevelDetailsPanel());
  }

  /**
   * TC-EWB-06 Step 3: Enters a generated random numeric value into tax23.
   */
  async enterTopDetailsNumericField(
    fieldName = 'tax23',
    value = String(Math.floor(100 + Math.random() * 9000)),
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  /**
   * TC-EWB-06 Step 4: Enters a generated random text value into name2334.
   */
  async enterTopDetailsTextField(
    fieldName = 'name2334',
    value = `N_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    return this.fillAddNewInput(fieldName, value);
  }

  /**
   * TC-EWB-6.2 Step 1: Refreshes latest transaction data so the newly created Details row
   * has its server parentRecordId bound, expands top-level Details and its first row,
   * then expands the non sub entity header.
   */
  async expandTopLevelDetailsRowForNonSubEntity(): Promise<boolean> {
    const refreshBtn = this.refreshLatestDataButton
      .or(this.page.locator('[title="Click here to get latest data"]'))
      .first();
    if (await refreshBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await refreshBtn.scrollIntoViewIfNeeded().catch(() => {});
      await refreshBtn.click();
      await this.waitForLoader();
    }

    await this.expandTopLevelDetailsSection();
    const topPanel = this.getTopLevelDetailsPanel();
    const nonSubHeader = this.getNonSubEntityHeader();

    if (!(await nonSubHeader.isVisible({ timeout: 1000 }).catch(() => false))) {
      await this.expandFirstRowInPanel(topPanel, /non\s*sub\s*entity/i);
    }

    return this.ensureAccordionExpanded(this.getNonSubEntityHeader());
  }

  /**
   * TC-EWB-6.2 Step 2: Clicks the Edit button on non sub entity and waits for the Edit dialog.
   */
  async clickEditNonSubEntity(): Promise<boolean> {
    await this.waitForLoader();
    const header = this.getNonSubEntityHeader();
    const editIcon = header
      .locator('span.entityEditIcon[title="Edit"], [title="Edit"]')
      .first();
    await editIcon.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await editIcon.scrollIntoViewIfNeeded().catch(() => {});
    await editIcon.click();
    await this.waitForLoader();

    const dialog = this.getEditNonSubEntityDialog();
    await dialog.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    return dialog.isVisible();
  }

  /**
   * TC-EWB-6.2 Steps 3-4: Enters a random value into name54 or adres inside Edit non sub entity.
   */
  async enterNonSubEntityField(
    fieldName: 'name54' | 'adres',
    value = `${fieldName === 'name54' ? 'N' : 'A'}_${generateRandomAlphanumeric(5)}`,
  ): Promise<string> {
    const dialog = this.getEditNonSubEntityDialog();
    const labelRegex = new RegExp(fieldName, 'i');
    const input = dialog
      .locator(`input[title="${fieldName}" i]`)
      .or(dialog.getByRole('textbox', { name: labelRegex }))
      .or(dialog.getByLabel(labelRegex))
      .or(
        dialog
          .locator('mat-form-field, .mat-mdc-form-field')
          .filter({
            has: dialog
              .locator('mat-label, label')
              .filter({ hasText: labelRegex }),
          })
          .locator('input'),
      )
      .first();

    await input.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.click();
    await input.fill(value);
    await expect(input).toHaveValue(value);
    await input.press('Tab');
    return value;
  }

  private async saveEntityEditDialog(dialog: Locator): Promise<boolean> {
    const saveBtn = dialog
      .locator('button[jf-ext-button-ct="save changes"]')
      .or(dialog.locator('button.btn-save:has-text("Save Changes")'))
      .or(dialog.getByRole('button', { name: 'Save Changes', exact: true }))
      .first();

    await saveBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await expect(saveBtn).toBeEnabled({ timeout: env.defaultTimeout });
    await saveBtn.scrollIntoViewIfNeeded().catch(() => {});
    await saveBtn.click();
    await this.waitForLoader();
    await dialog.waitFor({ state: 'hidden', timeout: env.navigationTimeout });
    return true;
  }

  /**
   * TC-EWB-6.2 Step 5: Clicks Save Changes on Edit non sub entity and waits for closure.
   */
  async clickEditNonSubEntitySaveChanges(): Promise<boolean> {
    return this.saveEntityEditDialog(this.getEditNonSubEntityDialog());
  }

  // ==========================================
  // TC-EWB-7: E3 Helpers
  // ==========================================

  private getE3Header(): Locator {
    return this.page
      .locator('mat-expansion-panel-header')
      .filter({
        has: this.page.locator('div.materialAccordionHeader[title="E3"]'),
      })
      .first();
  }

  private getEditE3Dialog(): Locator {
    return this.page.getByRole('dialog').filter({ hasText: 'Edit E3' }).first();
  }

  /**
   * TC-EWB-7 Step 1: Expands the E3 accordion header.
   */
  async expandE3Section(): Promise<boolean> {
    return this.ensureAccordionExpanded(this.getE3Header());
  }

  /**
   * TC-EWB-7 Step 2: Clicks the Edit button on E3 and waits for the Edit E3 dialog.
   */
  async clickEditE3(): Promise<boolean> {
    await this.waitForLoader();
    const header = this.getE3Header();
    await header.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await header.scrollIntoViewIfNeeded().catch(() => {});

    const editIcon = header
      .locator('span.entityEditIcon[title="Edit"], [title="Edit"]')
      .first();
    await editIcon.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await editIcon.click();
    await this.waitForLoader();

    const dialog = this.getEditE3Dialog();
    await dialog.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    return dialog.isVisible();
  }

  /**
   * TC-EWB-7 Step 3: Opens the Fld1 dropdown inside Edit E3, selects the target option, and verifies it.
   */
  async selectE3DropdownValue(optionText = '3.00'): Promise<boolean> {
    const dialog = this.getEditE3Dialog();
    const escapedOpt = optionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactOptionRegex = new RegExp(`^\\s*${escapedOpt}\\s*$`, 'i');

    const trigger = dialog
      .locator('mat-form-field, .mat-mdc-form-field')
      .filter({
        has: dialog
          .locator('mat-label, label')
          .filter({ hasText: /fld1|checkbx1/i }),
      })
      .locator('mat-select, [role="combobox"]')
      .or(dialog.getByRole('combobox', { name: /fld1|checkbx1/i }))
      .or(dialog.locator('mat-select, [role="combobox"]').first())
      .first();

    await trigger.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await trigger.scrollIntoViewIfNeeded().catch(() => {});
    await trigger.click();

    const overlayPane = this.page
      .locator('.cdk-overlay-pane')
      .filter({
        has: this.page.locator('[role="listbox"], .mat-mdc-select-panel'),
      })
      .last();
    await overlayPane.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });

    const option = overlayPane
      .locator('mat-option, [role="option"], span')
      .filter({ hasText: exactOptionRegex })
      .first();
    await option.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await option.click();
    await overlayPane
      .waitFor({ state: 'hidden', timeout: 3000 })
      .catch(() => {});

    if (await overlayPane.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
      await overlayPane
        .waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => {});
    }

    await expect(trigger).toContainText(exactOptionRegex);
    return true;
  }

  /**
   * TC-EWB-7 Step 4: Clicks Save Changes on Edit E3 and waits for dialog closure.
   */
  async clickEditE3SaveChanges(): Promise<boolean> {
    return this.saveEntityEditDialog(this.getEditE3Dialog());
  }

  // ==========================================
  // TC-EWB-8: Workflow Actions Helpers
  // ==========================================

  /**
   * Waits for any active .loaderImageContainer overlay used during workflow transitions.
   */
  private async waitForWorkflowLoader(timeout = 10000): Promise<void> {
    await this.waitForLoader();
    const overlay = this.page.locator('.loaderImageContainer:visible').first();
    if (await overlay.isVisible({ timeout: 500 }).catch(() => false)) {
      await overlay.waitFor({ state: 'hidden', timeout }).catch(() => {});
    }
  }

  /**
   * Opens the workflow Actions dropdown inside <app-workflow-stage-show>
   * and waits for an actual menu overlay (ignoring snackbars in .cdk-overlay-container).
   */
  private async openAppWorkflowActionsMenu(): Promise<boolean> {
    await this.waitForWorkflowLoader();

    const menuPanel = this.page
      .locator(
        '.cdk-overlay-pane [role="menu"], .cdk-overlay-pane .mat-mdc-menu-panel, .cdk-overlay-pane mat-menu-panel, .cdk-overlay-pane .wf-action-label',
      )
      .filter({ visible: true })
      .first();

    if (await menuPanel.isVisible({ timeout: 500 }).catch(() => false)) {
      return true;
    }

    const wfScope = this.page.locator('app-workflow-stage-show').first();
    const actionsTrigger = wfScope
      .locator('div, button, [role="button"], span')
      .filter({ hasText: /Actions/ })
      .filter({ has: wfScope.locator('text=arrow_drop_down') })
      .last()
      .or(wfScope.locator('span:text-is("Actions")').first())
      .first();

    await actionsTrigger.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await actionsTrigger.scrollIntoViewIfNeeded().catch(() => {});

    const clickedNormally = await actionsTrigger
      .click({ timeout: 4000 })
      .then(() => true)
      .catch(() => false);

    if (!clickedNormally) {
      await this.waitForWorkflowLoader(5000);
      await actionsTrigger
        .click({ force: true, timeout: 4000 })
        .catch(() => {});
    }

    const opened = await menuPanel
      .waitFor({ state: 'visible', timeout: 3000 })
      .then(() => true)
      .catch(() => false);

    if (!opened) {
      await actionsTrigger
        .evaluate((el: HTMLElement) => {
          const interactive =
            (el.closest('button, [role="button"], div') as HTMLElement) || el;
          interactive.click();
        })
        .catch(() => {});
      await menuPanel
        .waitFor({ state: 'visible', timeout: 3000 })
        .catch(() => {});
    }

    return menuPanel.isVisible().catch(() => false);
  }

  /**
   * Clicks a workflow action by exact <span class="wf-action-label"> text.
   * Supports inline workflow toolbar actions, Actions dropdown menu items,
   * and refreshing latest data when a preceding async workflow action is still processing.
   */
  async clickWorkflowActionLabel(actionLabel: string): Promise<boolean> {
    await this.waitForLoader();
    const escaped = actionLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactLabelRegex = new RegExp(`^\\s*${escaped}\\s*$`);

    const labelSpan = this.page
      .locator('span.wf-action-label, .wf-action-label')
      .filter({ hasText: exactLabelRegex });

    const parentAction = this.page
      .locator(
        'button, [role="menuitem"], a, li, div.wf-action-item, .mat-mdc-menu-item, .mat-menu-item',
      )
      .filter({ has: labelSpan });

    const findVisibleTarget = async (
      waitMs = 1000,
    ): Promise<Locator | null> => {
      const visibleParent = parentAction.filter({ visible: true }).first();
      if (
        await visibleParent.isVisible({ timeout: waitMs }).catch(() => false)
      ) {
        return visibleParent;
      }
      const visibleSpan = labelSpan.filter({ visible: true }).first();
      if (await visibleSpan.isVisible({ timeout: 500 }).catch(() => false)) {
        return visibleSpan;
      }
      return null;
    };

    const refreshBtn = this.refreshLatestDataButton
      .or(this.page.locator('[title="Click here to get latest data"]'))
      .first();

    let target = await findVisibleTarget(1000);

    const maxAttempts = 8;
    for (let attempt = 0; !target && attempt < maxAttempts; attempt++) {
      await this.openAppWorkflowActionsMenu();
      target = await findVisibleTarget(1500);
      if (target) {
        break;
      }

      await this.page.keyboard.press('Escape').catch(() => {});
      await this.page.waitForTimeout(1000);
      if (await refreshBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await refreshBtn.click().catch(() => {});
        await this.waitForLoader();
      }
    }

    let actionTarget: Locator;
    if (target) {
      actionTarget = target;
    } else {
      const fallbackSpan = labelSpan.first();
      await fallbackSpan.waitFor({
        state: 'visible',
        timeout: env.defaultTimeout,
      });
      actionTarget = fallbackSpan;
    }

    await actionTarget.scrollIntoViewIfNeeded().catch(() => {});
    const clicked = await actionTarget
      .click({ timeout: 5000 })
      .then(() => true)
      .catch(async () =>
        actionTarget
          .click({ force: true, timeout: 5000 })
          .then(() => true)
          .catch(() => false),
      );

    if (!clicked) {
      await actionTarget.evaluate((el: HTMLElement) => el.click());
    }

    return true;
  }

  /**
   * Waits for a snackbar notification matching the expected text and verifies it.
   */
  async verifyWorkflowActionSnackbar(
    expectedMessage: string,
    timeout = env.defaultTimeout,
  ): Promise<boolean> {
    const snackbar = this.page
      .locator(
        'mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-container, [role="alert"], .toast-message, snack-bar-container, .cdk-overlay-container [role="status"]',
      )
      .filter({ hasText: expectedMessage })
      .filter({ visible: true })
      .first();

    await snackbar.waitFor({ state: 'visible', timeout });
    const text = (await snackbar.innerText()).trim();
    await this.waitForLoader();
    return text.toLowerCase().includes(expectedMessage.toLowerCase());
  }

  /**
   * Clicks a workflow action label and verifies the resulting snackbar notification.
   */
  async performWorkflowActionAndVerifySnackbar(
    actionLabel: string,
    expectedMessage: string,
  ): Promise<boolean> {
    await this.clickWorkflowActionLabel(actionLabel);
    return this.verifyWorkflowActionSnackbar(expectedMessage);
  }

  /**
   * TC-EWB-8 Step 5: Clicks 'accept' workflow action and fills textarea[name="workflowAction"]
   * with generated random data.
   */
  async clickAcceptAndFillWorkflowTextarea(
    value = `WF_${generateRandomAlphanumeric(8)}`,
  ): Promise<string> {
    await this.clickWorkflowActionLabel('accept');
    await this.waitForLoader();

    const dialogTextarea = this.page
      .locator(
        '.cdk-overlay-pane textarea[name="workflowAction"], [role="dialog"] textarea[name="workflowAction"], mat-dialog-container textarea[name="workflowAction"]',
      )
      .or(this.page.locator('textarea[name="workflowAction"]'))
      .filter({ visible: true })
      .first();

    await dialogTextarea.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await dialogTextarea.scrollIntoViewIfNeeded().catch(() => {});
    await dialogTextarea.click();
    await dialogTextarea.fill(value);
    await expect(dialogTextarea).toHaveValue(value);
    return value;
  }

  /**
   * TC-EWB-8 Step 6: Clicks <span class="button-text">Submit</span> and verifies
   * the snackbar message for the accept workflow action.
   */
  async clickWorkflowSubmitAndVerifySnackbar(
    expectedMessage = 'accept action has been received and is being processed',
  ): Promise<boolean> {
    const dialogScope = this.page
      .locator('.cdk-overlay-pane, [role="dialog"], mat-dialog-container')
      .filter({ has: this.page.locator('textarea[name="workflowAction"]') })
      .last();

    const scopedSubmit = dialogScope
      .locator(
        'button:has(span.button-text:text-is("Submit")), span.button-text:text-is("Submit")',
      )
      .filter({ visible: true })
      .first();

    const globalSubmit = this.page
      .locator(
        'button:has(span.button-text:text-is("Submit")), span.button-text:text-is("Submit")',
      )
      .filter({ visible: true })
      .last();

    const submitBtn = (await scopedSubmit
      .isVisible({ timeout: 2000 })
      .catch(() => false))
      ? scopedSubmit
      : globalSubmit;

    await submitBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await submitBtn.scrollIntoViewIfNeeded().catch(() => {});
    await submitBtn
      .click({ timeout: 5000 })
      .catch(() => submitBtn.click({ force: true, timeout: 5000 }));

    return this.verifyWorkflowActionSnackbar(expectedMessage);
  }
}
