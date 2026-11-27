import { type BrowserContext, type Page } from '@playwright/test';
import { test, expect, AllureReporter } from '../../src/fixtures/fixtures.js';
import * as allure from 'allure-js-commons';
import { AppTesting1 } from '../../src/pages/saucedemo/AppTesting1.js';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { EWB_DATA } from '../../src/data/ewbData.js';
import { VALID_USER } from '../../src/data/users.js';
import { env } from '../../src/config/env.js';

const APP_TESTING_1_CONFIG = {
  appName: 'AppTesting1',
  appCategory: EWB_DATA.appCategory,
} as const;

test.describe('AppTesting1 Manual End-to-End Suite', { tag: '@ewb' }, () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000);
    context = await browser.newContext({
      storageState: env.authFile,
      viewport: null,
    });
    page = await context.newPage();

    // Automatically normalize ui-config defaultLanguage to target language (e.g. for sa.qa)
    await page.route('**/ui-config', async (route) => {
      try {
        const response = await route.fetch();
        const json = await response.json();
        const targetLang = env.appLanguage || 'en';
        if (json.defaultLanguage && json.defaultLanguage !== targetLang) {
          json.defaultLanguage = targetLang;
        }
        await route.fulfill({ response, json });
      } catch {
        await route.continue().catch(() => {});
      }
    });

    // Authenticate once if session is not already restored from storageState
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

  test.beforeEach(async () => {
    test.setTimeout(120_000);
    await allure.parentSuite('End-to-End (UI)');
    await allure.epic('Manual Testing on AppTesting1');
    await allure.feature('AppTesting1');
    await allure.owner('Quality Engineering');
  });

  test.afterEach(async ({}, testInfo) => {
    if (page && testInfo.status !== testInfo.expectedStatus) {
      const errorMsg =
        testInfo.error?.message || 'Test assertion or lifecycle failure';
      await AllureReporter.attachFailureCard(testInfo.title, errorMsg, {
        url: page.url(),
        durationMs: testInfo.duration,
        retry: testInfo.retry,
      });

      await AllureReporter.attachScreenshot(
        page,
        'Failure Screenshot - Active Viewport',
      );
    }
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test(
    'TC-EWB-01: Test Case 1 - Initiate Transformation Process with AppTesting1 app',
    { tag: ['@smoke', '@regression'] },
    async () => {
      await allure.story(
        'Test Case 4: Initiate Transformation Process with AppTesting1 app',
      );
      const ewb = new AppTesting1(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open AppTesting1 app via Process Now', async () => {
        const opened = await ewb.openAppWithProcessNow(
          APP_TESTING_1_CONFIG.appName,
          APP_TESTING_1_CONFIG.appCategory,
        );
        expect(opened).toBe(true);
      });

      await test.step('3. Click on the New Process button and select Manual', async () => {
        const dialogOpened = await ewb.definePreCaptureAttributes();
        expect(dialogOpened).toBe(true);
      });

      await test.step('4. Enter random value in prexcap field', async () => {
        const prexcapValue = await ewb.enterPrexcapValue();
        expect(prexcapValue.length).toBeGreaterThan(0);
      });

      await test.step('5. Enter random values in Businesskey and Businesskey11 fields', async () => {
        const { businessKey, businessKey11 } = await ewb.enterBusinessKeys();
        expect(businessKey.length).toBeGreaterThan(0);
        expect(businessKey11.length).toBeGreaterThan(0);
      });

      await test.step('6. Click on the Initiate Transaction button', async () => {
        const initiated = await ewb.clickInitiateTransaction();
        expect(initiated).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-02: Test Case 2 Click on Edit Primary entity',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 2: Click on Edit Primary entity');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on edit button in Edit Primary entity', async () => {
        expect(await ewb.clickEditPrimaryEntity()).toBe(true);
      });

      await test.step('2. Enter 456788.98 in DoubleField', async () => {
        const entered = await ewb.enterDoubleFieldValue('456788.98');
        expect(entered).toBe('456788.98');
      });

      await test.step('3. Click on attachment field and attach file', async () => {
        expect(await ewb.attachFileInPrimaryEntity()).toBe(true);
      });

      await test.step('4. Enter random data in txtarea field', async () => {
        const text = await ewb.enterTxtAreaRandomData();
        expect(text.length).toBeGreaterThan(0);
      });

      await test.step('5. Select dropdown menu and select value 2014', async () => {
        expect(await ewb.selectDropdownMenuValue('2014')).toBe(true);
      });

      await test.step('6. Select checkbox and select value 2014', async () => {
        expect(await ewb.selectCheckboxByLabel('2014')).toBe(true);
      });

      await test.step('7. Select dropdown and select value 2014', async () => {
        expect(await ewb.selectDropdownOption('2014')).toBe(true);
      });

      await test.step('8. Enter random data in password field', async () => {
        const pwd = await ewb.enterPasswordRandomData();
        expect(pwd.length).toBeGreaterThan(0);
      });

      await test.step('9. Click on Save Changes button', async () => {
        expect(await ewb.clickSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-03: Test Case 2 Click on Add New button and Add New Records',
    { tag: ['@regression'] },
    async () => {
      await allure.story(
        'Test Case 2: Click on Add New button and Add New Records',
      );
      const ewb = new AppTesting1(page);

      await test.step('0. Click on Add New button', async () => {
        expect(await ewb.clickAddNewRecord()).toBe(true);
      });

      await test.step('1. Text Box (TEXTBX1): enter generated random text', async () => {
        const val = await ewb.enterTextBox1();
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('2. Number Field (TEXTBX2): enter numbers only (3553)', async () => {
        const val = await ewb.enterTextBox2('3553');
        expect(val).toBe('3553');
      });

      await test.step('3. Text Area (textarea2): enter generated random value', async () => {
        const val = await ewb.enterFirstTextArea2();
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('4. Year Dropdown (YEAR1): select 2014 and verify', async () => {
        expect(await ewb.selectYear1Dropdown('2014')).toBe(true);
      });

      await test.step('5. Radio Button (radio1): select YES and verify single selection', async () => {
        expect(await ewb.selectRadio1Option('YES')).toBe(true);
      });

      await test.step('6. Checkbox / Dropdown (checkbx1): select YES and verify', async () => {
        expect(await ewb.selectCheckbx1Option('YES')).toBe(true);
      });

      await test.step('7. Password Field (PASSWORD1): enter random password and toggle eye icon', async () => {
        const pwd = await ewb.enterPassword1AndToggleVisibility();
        expect(pwd.length).toBeGreaterThan(0);
      });

      await test.step('8. Tax Grid (taxgrd): enter numeric data, verify, and save', async () => {
        expect(
          await ewb.fillAndSaveGridField('taxgrd', [
            'tax1',
            'addtax',
            'addtax desc',
          ]),
        ).toBe(true);
      });

      await test.step('9. Grid Field (grid123): enter grid data, verify, and save', async () => {
        expect(await ewb.fillAndSaveGridField('grid123')).toBe(true);
      });

      await test.step('10. Save Changes: save record before uploading attachments', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });

      await test.step('11. Reopen saved record for edit to upload attachments', async () => {
        expect(await ewb.openSavedRecordForEdit()).toBe(true);
      });

      await test.step('12. Attachment Field (attchmnt2): attach file and verify', async () => {
        expect(await ewb.attachFileToAddNewField('attchmnt2', 'xml')).toBe(
          true,
        );
      });

      await test.step('13. ZIP Attachment Field (zipattachment): attach ZIP file and verify', async () => {
        expect(await ewb.attachFileToAddNewField('zipattachment', 'zip')).toBe(
          true,
        );
      });

      await test.step('14. Text Area (textarea2): enter generated random value', async () => {
        const val = await ewb.enterFirstTextArea2();
        expect(val.length).toBeGreaterThan(0);
      });


      await test.step('15. Save Changes: click Save Changes to submit updated record', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-04: Test Case 4 Click on Edit Data info',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 4: Click on Edit Data info');
      const ewb = new AppTesting1(page);

      await test.step('0. Click Edit on Data info section', async () => {
        expect(await ewb.clickEditDataInfo()).toBe(true);
      });

      await test.step('1. Text Box (TEXTBX1): enter generated random value', async () => {
        const val = await ewb.enterDataInfoName();
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('2. Year Dropdown (YEAR1): select 2014 and verify', async () => {
        expect(await ewb.selectDataInfoYear3('2014')).toBe(true);
      });

      await test.step('3. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickEditDataInfoSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-4.1: Test Case 4.1 Click on Edit Data info',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 4.1: Click on Edit Data info');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on header expansion sub Info (Emp details)', async () => {
        expect(await ewb.expandSubInfoSection('Emp details')).toBe(true);
      });

      await test.step('2. Click on Add New button and Add New Records', async () => {
        expect(await ewb.clickSubInfoAddNew('Emp details')).toBe(true);
      });

      await test.step('3. Text Box (address): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('address');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('4. Text Box (empid): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('empid');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('5. Text Box (city): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('city');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('6. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-4.2: Test Case 4.1 Click on Edit Data info',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 4.2: Click on Edit Inform NonArray');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on header expansion for INFORM NONARRAY', async () => {
        expect(await ewb.expandInformNonArraySection()).toBe(true);
      });

      await test.step('2. Click on Edit button', async () => {
        expect(await ewb.clickEditInformNonArray()).toBe(true);
      });

      await test.step('3. Text Box (tax123): enter generated random numeric value', async () => {
        const val = await ewb.enterInformNonArrayNumericField();
        expect(val).toMatch(/^\d+$/);
      });

      await test.step('4. Text Box (descrptn): enter generated random value', async () => {
        const val = await ewb.enterInformNonArrayTextField();
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('6. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickEditInformNonArraySaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-05: Test Case 5 Click on Add New button and Add New Records EMP DETAILS',
    { tag: ['@regression'] },
    async () => {
      await allure.story(
        'Test Case 5: Click on Add New button and Add New Records EMP DETAILS',
      );
      const ewb = new AppTesting1(page);

      await test.step('1. Click on header expansion sub Info for EMP DETAILS', async () => {
        expect(await ewb.expandEmpDetailsSection()).toBe(true);
      });

      await test.step('2. Click on Add New button and Add New Records', async () => {
        expect(await ewb.clickEmpDetailsAddNew()).toBe(true);
      });

      await test.step('3. Text Box (address): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('address');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('4. Text Box (empid): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('empid');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('5. Text Box (city): enter generated random value', async () => {
        const val = await ewb.enterSubInfoTextField('city');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('6. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-5.1: Test Case 5.1 Click on Details',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 5.1: Click on Details');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on row expansion inside EMP DETAILS', async () => {
        expect(await ewb.expandEmpDetailsFirstRow()).toBe(true);
      });

      await test.step('2. Click on header expansion Details', async () => {
        expect(await ewb.expandNestedDetailsSection()).toBe(true);
      });

      await test.step('3. Click on Add New button and Add New Records', async () => {
        expect(await ewb.clickNestedDetailsAddNew()).toBe(true);
      });

      await test.step('4. Text Box (amout): enter generated random numeric value', async () => {
        const val = await ewb.enterNestedDetailsNumericField('amout');
        expect(val).toMatch(/^\d+$/);
      });

      await test.step('5. Text Box (amount2): enter generated random numeric value', async () => {
        const val = await ewb.enterNestedDetailsNumericField('amount2');
        expect(val).toMatch(/^\d+$/);
      });

      await test.step('6. Dropdown (lookupvalue): select YES and verify', async () => {
        expect(await ewb.selectNestedDetailsLookupValue('YES')).toBe(true);
      });

      await test.step('7. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-5.2: Test Case 5.2 Click on Edit Data info',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 5.2: Click on enty under Details');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on row expansion inside Details', async () => {
        expect(await ewb.expandNestedDetailsFirstRow()).toBe(true);
      });

      await test.step('2. Click on header expansion enty', async () => {
        expect(await ewb.expandEntySection()).toBe(true);
      });

      await test.step('3. Click on Add New button and Add New Records', async () => {
        expect(await ewb.clickEntyAddNew()).toBe(true);
      });

      await test.step('4. Text Box (salary): enter generated random numeric value', async () => {
        const val = await ewb.enterEntyNumericField('salary');
        expect(val).toMatch(/^\d+$/);
      });

      await test.step('5. Text Box (dept): enter generated random value', async () => {
        const val = await ewb.enterEntyTextField('dept');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('6. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-06: Test Case 6 Click on Details Entity',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 6: Click on Details Entity');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on header expansion Details', async () => {
        expect(await ewb.expandTopLevelDetailsSection()).toBe(true);
      });

      await test.step('2. Click on Add New button and Add New Records', async () => {
        expect(await ewb.clickTopLevelDetailsAddNew()).toBe(true);
      });

      await test.step('3. Text Box (tax23): enter generated random numeric value', async () => {
        const val = await ewb.enterTopDetailsNumericField('tax23');
        expect(val).toMatch(/^\d+$/);
      });

      await test.step('4. Text Box (name2334): enter generated random value', async () => {
        const val = await ewb.enterTopDetailsTextField('name2334');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('5. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickAddNewSaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-6.2: Test Case 6.2 Click on non sub entity',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 6.2: Click on non sub entity');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on row expansion inside Details for non sub entity', async () => {
        expect(await ewb.expandTopLevelDetailsRowForNonSubEntity()).toBe(true);
      });

      await test.step('2. Click on edit button for non sub entity', async () => {
        expect(await ewb.clickEditNonSubEntity()).toBe(true);
      });

      await test.step('3. Text Box (name54): enter generated random value', async () => {
        const val = await ewb.enterNonSubEntityField('name54');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('4. Text Box (adres): enter generated random value', async () => {
        const val = await ewb.enterNonSubEntityField('adres');
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('5. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickEditNonSubEntitySaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-7: Test Case 7 Click on E3',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 7: Click on E3');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on header expansion E3', async () => {
        expect(await ewb.expandE3Section()).toBe(true);
      });

      await test.step('2. Click on edit button for E3', async () => {
        expect(await ewb.clickEditE3()).toBe(true);
      });

      await test.step('3. Dropdown (Fld1): open dropdown, select 3.00, and verify selection', async () => {
        expect(await ewb.selectE3DropdownValue('3.00')).toBe(true);
      });

      await test.step('4. Save Changes: click Save Changes to submit form', async () => {
        expect(await ewb.clickEditE3SaveChanges()).toBe(true);
      });
    },
  );

  test(
    'TC-EWB-8: Test Case 7 Performed workflow actions',
    { tag: ['@regression'] },
    async () => {
      await allure.story('Test Case 7: Performed workflow actions');
      const ewb = new AppTesting1(page);

      await test.step('1. Click on Proceed button and verify snackbar message', async () => {
        expect(
          await ewb.performWorkflowActionAndVerifySnackbar(
            'Proceed',
            'Proceed action has been received and is being processed',
          ),
        ).toBe(true);
      });

      await test.step('2. Click on Button button and verify snackbar message', async () => {
        expect(
          await ewb.performWorkflowActionAndVerifySnackbar(
            'Button',
            'Button action has been received and is being processed',
          ),
        ).toBe(true);
      });

      await test.step('3. Click on Execute Rules button and verify snackbar message', async () => {
        expect(
          await ewb.performWorkflowActionAndVerifySnackbar(
            'Execute Rules',
            'Execute Rules action has been received and is being processed',
          ),
        ).toBe(true);
      });

      await test.step('4. Click on Generate Reports button and verify snackbar message', async () => {
        expect(
          await ewb.performWorkflowActionAndVerifySnackbar(
            'Generate Reports',
            'Generate Reports action has been received and is being processed',
          ),
        ).toBe(true);
      });

      await test.step('5. Click on accept and fill workflowAction textarea with random data', async () => {
        const val = await ewb.clickAcceptAndFillWorkflowTextarea();
        expect(val.length).toBeGreaterThan(0);
      });

      await test.step('6. Click on Submit button and verify snackbar message', async () => {
        expect(
          await ewb.clickWorkflowSubmitAndVerifySnackbar(
            'accept action has been received and is being processed',
          ),
        ).toBe(true);
      });
    },
  );
});
