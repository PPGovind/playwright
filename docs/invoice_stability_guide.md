# Root Cause Analysis & Resolution Guide: Invoice Processing Stability

## Overview

This document delivers the comprehensive root cause investigation and technical resolution for continuous page reloading, micro-blinking, and infinite loading states across Taxilla ERP invoice processing screens (`/transactions`, `/eninvoice`, `/enreport`).

---

## 1. Visual Evidence & Video Forensic Analysis

Three video recordings were captured by the testing team and analyzed frame-by-frame:

| Issue       | Source Video                                   | Extracted Metric                                                                                         | Forensic Finding                                                                                                                                                                                                                                             |
| :---------- | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Issue 1** | `Recording 2026-10-29- Auto Page Refresh..mp4` | Periodic reload every **exact 10.0s** ($t=7.00\text{s}, 17.07\text{s}$)                                  | $1.72\text{M}$ pixels wiped out to a blank screen with pulsing green dots. Traced to a global auto-refresh polling interval (`setInterval(..., 10000)`) setting `isLoading = true` at the root router-outlet level.                                          |
| **Issue 2** | `Recording 2026-11-04 120947.mp4`              | Oscillation every **300–400ms** ($t=0.7\text{s}, 1.0\text{s}, 1.5\text{s}, 1.9\text{s}, 2.5\text{s}...$) | Pulsing green dots in `Invoice Details` above table headers animate endlessly. Traced to template binding re-evaluating new object references in change detection, combined with an invoice processing observable lacking `finalize(() => loading = false)`. |
| **Issue 3** | `Screen Recording 2026-10-10 151232.mp4`       | Reload storm at $t=0.73\text{s}, 8.00\text{s}, 11.10\text{s}, 19.00\text{s}$                             | Warning dialog displayed: `Warnings: 1. Get Document Response Failed : 404:`. The status polling pipeline lacked an exit condition for 404, triggering fallback page reloads (`window.location.reload()`) upon receiving non-200 responses.                  |

---

## 2. Common Architectural Root Cause

Across all three scenarios, the common root cause is **fragile asynchronous lifecycle management**:

1. **Coarse-Grained Loading State Bound to Router View**: Setting `this.isLoading = true` on the parent component unmounts the child DOM subtree (`*ngIf="!isLoading"`), wiping out user context rather than updating data in-place.
2. **Unmetered Polling Without Backoff or Termination**: Polling intervals continue firing indefinitely, failing to stop upon receiving 404 or terminal statuses.
3. **Missing `finalize()` Execution**: Loading spinners remain active whenever an HTTP error or unhandled rejection skips the success handler.

---

## 3. Frontend Application Remediation (Angular / RxJS)

To resolve the root cause permanently in the frontend application:

### A. Bound Polling and Handle 404 Gracefully

```typescript
// Before (Problematic):
interval(10000).subscribe(() => this.reloadEntirePage());

// After (Permanent Fix):
this.statusSubscription = interval(10000)
  .pipe(
    takeUntilDestroyed(this.destroyRef),
    switchMap(() =>
      this.invoiceService.getDocumentStatus(docId).pipe(
        catchError((error) => {
          if (error.status === 404) {
            // Stop polling and display non-intrusive warning
            this.toastr.warning('Document not found (404)');
            return EMPTY;
          }
          return throwError(() => error);
        }),
      ),
    ),
    takeWhile((res) => res.status === 'IN_PROGRESS', true),
  )
  .subscribe((status) => {
    this.updateInvoiceRowInPlace(status);
  });
```

### B. Ensure Loader Resets on Success and Error

```typescript
// Guarantee loading flags are dismissed
this.invoiceService
  .processInvoice(payload)
  .pipe(
    finalize(() => {
      this.isProcessing = false;
      this.cdr.markForCheck();
    }),
  )
  .subscribe({
    next: (res) => this.handleProcessSuccess(res),
    error: (err) => this.handleProcessError(err),
  });
```

---

## 4. Test Automation Framework Implementation

We added a dedicated TypeScript architecture in this repository to actively detect and prevent stability regressions:

1. **[`src/pages/saucedemo/InvoiceStabilityPage.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/pages/saucedemo/InvoiceStabilityPage.ts)**:
   - **Real-Time Stability Watchdog**: Hooks into `page.on('framenavigated')` and `page.on('load')` to monitor unexpected page reloads.
   - **DOM Thrashing Observer**: Detects high-frequency subtree insertions/removals (blinking).
   - **Infinite Loader Guard**: Ensures spinners dismiss within defined SLA timeouts.
   - **Runaway Polling Detector**: Detects runaway duplicate request storms on any endpoint.
   - Encapsulates dedicated methods for:
     - `searchAndVerifyInvoiceStability(invoiceNo)`
     - `processInvoiceAndVerifyCompletion(timeoutMs)`
     - `clearErrorInvoiceWorkflow()`
2. **[`tests/e2e/invoiceProcessingStability.spec.ts`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/tests/e2e/invoiceProcessingStability.spec.ts)**:
   - Automated end-to-end test cases covering Issue 1, Issue 2, and Issue 3.
3. **[`src/data/locators.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/src/data/locators.json)**:
   - Multi-strategy locators for Invoice Search, Details, Process, Work Actions, Validate, Get Status, and Loaders.
4. **[`package.json`](file:///D:/playwright-typescript-framework-main/playwright-typescript-framework-main/package.json)**:
   - Added npm scripts: `npm run test:stability` and `npm run test:stability:headed`.

---

## 5. Running the Stability Suite

```powershell
# Run stability tests in headless mode
npm run test:stability

# Run stability tests with visible browser
npm run test:stability:headed
```
