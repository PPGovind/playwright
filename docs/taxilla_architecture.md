# Architecture Guide: Folders, Files & Taxilla QA Access Steps

This document provides a detailed breakdown of the framework's directory structure, explaining the role of each folder and file, and showing exactly how they collaborate to execute the **Steps to Access the Taxilla QA Application**.

---

## 1. Project Directory Structure Overview

The framework follows the industry-standard **Page Object Model (POM)** with layered separation of concerns:

```
playwright-typescript-framework/
│
├── .auth/                               # Persisted authentication state
│   └── user.json                        # Saved cookies & local storage after login
│
├── src/                                 # Core application automation layer
│   ├── config/                          # Environment configuration & validation
│   │   └── env.ts                       # Reads .env, exposes typed config and timeouts
│   ├── data/                            # Test data & locator definitions
│   │   ├── locators.json                # User-defined multi-strategy locator repository
│   │   ├── users.ts                     # User credentials and negative login scenarios
│   │   ├── products.ts                  # Supplementary domain data
│   │   └── todos.ts                     # Supplementary domain data
│   ├── fixtures/                        # Custom Playwright test fixtures
│   │   └── fixtures.ts                  # Extends test with pre-initialized page objects
│   └── pages/                           # Page Object classes (POM)
│       ├── BasePage.ts                  # Base class for shared page navigation & assertions
│       └── saucedemo/
│           └── LoginPage.ts             # Taxilla ERP Login & 2FA page object
│
├── tests/                               # Test specifications
│   └── e2e/                             # End-to-end user workflows
│       ├── auth.setup.ts                # One-time login setup project (runs first)
│       └── login.spec.ts                # 5-step login test and negative scenarios
│
├── .env                                 # Environment secrets (URLs, credentials, 2FA answers)
├── playwright.config.ts                 # Master Playwright engine configuration
├── package.json                         # NPM scripts and project dependencies
├── tsconfig.json                        # TypeScript compiler paths and options
└── walkthrough.md                       # Execution report and test history
```

---

## 2. Explanation of Key Folders

### `src/config/` (Configuration Layer)

- **Purpose**: Centralizes environment-specific settings so test scripts never hardcode URLs, usernames, or secrets.
- **Key Files**:
  - **[`src/config/servers.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/config/servers.json)**: Central JSON registry of all known QA, UAT, and Live server profiles.
  - **[`src/config/servers.config.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/config/servers.config.ts)**: Type-safe configuration resolver and dynamic pattern handler (`*.qa`, `*.uat`).
  - **[`src/config/envGenerator.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/config/envGenerator.ts)**: Synchronizes `.env` dynamically when switching server targets while keeping passwords and secrets safe.
  - **[`src/config/env.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/config/env.ts)**:
    - Loads `.env` using `dotenv`.
    - Detects target server from CLI (`--server`), environment variables (`TARGET_SERVER`, `SERVER`), or npm config.
    - Exposes typed variables: `env.serverKey`, `env.baseUrl`, `env.environment`, `env.username`, `env.password`, `env.authFile`, timeouts.
    - Contains `validateAuthConfig()` to throw early descriptive errors if mandatory variables are missing.

---

### `src/data/` (Test Data & Locator Repository)

- **Purpose**: Separates test inputs and element selectors from test logic.
- **Key File 1: [`src/data/locators.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/locators.json)**:
  - Contains the user's JSON locator schema for Taxilla ERP:
    - `Login Username`: ARIA, CSS (`input#userId`), XPath (`//input[@id='userId']`).
    - `Login Password`: ARIA, CSS (`input#userPassword`), XPath (`//input[@id='userPassword']`).
    - `Login Submit`: ARIA, CSS (`button[title='Submit'], button.primary`), XPath.
    - `Security Answer 1`: ARIA, CSS (`input#securityAnswer1`), XPath.
    - `Security Answer 2`: ARIA, CSS (`input#securityAnswer2`), XPath.
    - `Login Submit1`: ARIA, CSS (`button[title='Submit']`), XPath.
    - `Login Error Message`: Alert/Toast container selectors.
    - `Login Loading Indicator`: Loader element selectors.
- **Key File 2: [`src/data/users.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/users.ts)**:
  - Defines `VALID_USER` (`Demokttest` and password).
  - Defines `LOGIN_SCENARIOS` for data-driven negative testing (`wrong password`, `missing password`, `missing username`).

---

### `src/pages/` (Page Object Model Layer)

- **Purpose**: Encapsulates all page interactions, element locators, and UI actions into reusable classes.
- **Key File: [`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts)**:
  - Inherits from [`BasePage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/BasePage.ts).
  - Imports `locators.json` and instantiates multi-strategy locators using `.or()`.
  - Methods:
    - `goto()`: Navigates to the base URL (`https://qa.taxilla.com`).
    - `login(user, pass)`: Fills username and password, clicks Login Submit.
    - `completeTwoFactorAuthentication(a1, a2)`: Waits for 2FA screen, fills answers, clicks Submit1.
    - `expectHomePageVisible(username)`: Asserts redirection, page title `enComply`, username badge `Demokttest`, and `Transactions` workspace heading.
    - `expectError(message)`: Validates inline validation hints and toast notifications.

---

### `tests/e2e/` (Test Suites Layer)

- **Purpose**: Contains executable test scenarios written using Playwright Test.
- **Key File 1: [`tests/e2e/auth.setup.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/tests/e2e/auth.setup.ts)**:
  - Runs before all other suites under the `setup-chromium` project.
  - Authenticates `Demokttest`, completes 2FA, and saves session cookies/tokens to `.auth/user.json`.
- **Key File 2: [`tests/e2e/login.spec.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/tests/e2e/login.spec.ts)**:
  - Implements the primary test: `Steps 1 to 5: Successful login and Home page access`.
  - Executes negative test scenarios to verify error handling.

---

### `.auth/` (Session Cache)

- **Key File: [`.auth/user.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/.auth/user.json)**:
  - Stores browser storage state (cookies, local storage, authorization tokens) generated by `auth.setup.ts`. Subsequent test suites reuse this file to stay logged in without repeating the login UI flow.

---

## 3. Step-by-Step Mapping: Accessing the Taxilla QA Application

The following diagram and table show how each of the 5 requested steps maps directly to the folders and files:

```mermaid
flowchart TD
    subgraph Step1["Step 1: Open the Application"]
        ENV[".env / src/config/env.ts<br/>BASE_URL=https://qa.taxilla.com"] --> GOTO["LoginPage.goto()<br/>tests/e2e/login.spec.ts"]
    end

    subgraph Step2["Step 2: Enter Login Credentials"]
        DATA_U["src/data/users.ts<br/>VALID_USER (Demokttest)"] --> LOGIN_ACT["LoginPage.login()<br/>src/data/locators.json (Username, Password, Submit)"]
    end

    subgraph Step3["Step 3: Complete Two-Factor Authentication"]
        DATA_2FA[".env<br/>SECURITY_ANSWER_1=test<br/>SECURITY_ANSWER_2=test"] --> TFA_ACT["LoginPage.completeTwoFactorAuthentication()<br/>src/data/locators.json (Answer 1, Answer 2, Submit1)"]
    end

    subgraph Step4["Step 4: Verify Successful Login"]
        TFA_ACT --> REDIR["waitForURL(!/auth/login/)<br/>LoginPage.ts & tests/e2e/login.spec.ts"]
    end

    subgraph Step5["Step 5: Verify Landing Page"]
        REDIR --> HOME_VERIF["LoginPage.expectHomePageVisible()<br/>Assert URL: /organizations/.../transactions<br/>Assert Title: enComply<br/>Assert User Header: Demokttest<br/>Assert Section: Transactions"]
    end

    Step1 --> Step2 --> Step3 --> Step4 --> Step5
```

### Detailed Step-by-Step Matrix

| Step                                | Action Description                                                                                     | Associated Files & Folders                                                                                                                                                                                                                                                                                                                                                                                                              | Function / Locator Used                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Step 1: Open the application**    | Launch browser and navigate to `https://qa.taxilla.com`                                                | [`.env`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/.env)<br>[`src/config/env.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/config/env.ts)<br>[`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts)                                     | `login.goto()` navigates to `env.baseUrl` (`https://qa.taxilla.com`)                                                                   |
| **Step 2: Enter login credentials** | Enter Username (`Demokttest`), Password, click Submit                                                  | [`src/data/locators.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/locators.json)<br>[`src/data/users.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/users.ts)<br>[`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts) | `login.login(VALID_USER.username, VALID_USER.password)` fills `Login Username` & `Login Password` and clicks `Login Submit`            |
| **Step 3: Complete 2FA**            | Wait for 2FA screen, enter Security Answer 1 (`test`) & 2 (`test`), click Submit                       | [`src/data/locators.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/locators.json)<br>[`.env`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/.env)<br>[`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts)                           | `login.completeTwoFactorAuthentication('test', 'test')` populates `Security Answer 1` & `Security Answer 2` and clicks `Login Submit1` |
| **Step 4: Verify successful login** | Wait for authentication to complete and verify redirect away from `/auth/login`                        | [`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts)<br>[`tests/e2e/login.spec.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/tests/e2e/login.spec.ts)                                                                                                                                | `page.waitForURL((url) => !url.pathname.includes('/auth/login'))` confirms auth session issuance                                       |
| **Step 5: Verify the landing page** | Confirm Taxilla Home page is displayed, user header shows `Demokttest`, workspace shows `Transactions` | [`src/pages/saucedemo/LoginPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/LoginPage.ts)<br>[`tests/e2e/login.spec.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/tests/e2e/login.spec.ts)                                                                                                                                | `login.expectHomePageVisible('Demokttest')` asserts URL, title (`enComply`), user badge, and workspace elements                        |

---

## 4. User Review Required

> [!NOTE]
> This architectural documentation is now preserved in your artifacts directory.
> Would you like this guide also copied directly to your project documentation folder (e.g., [`docs/architecture.md`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/docs/architecture.md)) for your team's reference?
