import { test, expect } from '@playwright/test';
import { InvoiceStabilityPage } from '../../src/pages/saucedemo/InvoiceStabilityPage.js';

test.describe('Invoice Stability Logic Unit Tests', () => {
  test('passes when table header is not loading and no micro-blinking occurs', async ({
    page,
  }) => {
    // Setup clean table without active loaders
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head><title>Stable Invoice Table</title></head>
        <body>
          <div class="invoice-container">
            <div class="table-header">
              <div class="header-cell">Invoice #</div>
              <div class="header-cell">Status</div>
            </div>
            <table>
              <tbody>
                <tr>
                  <td>InvUOapWGO8Kx</td>
                  <td>Generated</td>
                </tr>
              </tbody>
            </table>
          </div>
        </body>
      </html>
    `);

    const stability = new InvoiceStabilityPage(page);
    stability.startStabilityMonitoring();

    const result = await stability.monitorMicroBlinkingAndTableLoader({
      durationMs: 1500,
      sampleIntervalMs: 350,
    });

    expect(result.isStable).toBe(true);
    expect(result.isLoading).toBe(false);
    expect(result.hasMicroBlinking).toBe(false);
    expect(result.blinkingOscillations).toBe(0);
  });

  test('detects micro-blinking oscillation occurring every 300-400ms above table headers', async ({
    page,
  }) => {
    // Setup page with oscillating loader above table header
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head><title>Unstable Table</title></head>
        <body>
          <div class="invoice-container">
            <div id="loader" class="green-dots loaderImageContainer" style="width: 50px; height: 10px; display: block;"></div>
            <div class="table-header">
              <div class="header-cell">Invoice #</div>
            </div>
          </div>
          <script>
            // Simulate micro-blinking every 350ms
            const loader = document.getElementById('loader');
            setInterval(() => {
              loader.style.display = loader.style.display === 'none' ? 'block' : 'none';
            }, 350);
          </script>
        </body>
      </html>
    `);

    const stability = new InvoiceStabilityPage(page);
    stability.startStabilityMonitoring();

    const result = await stability.monitorMicroBlinkingAndTableLoader({
      durationMs: 3000,
      sampleIntervalMs: 350,
    });

    // Should detect micro-blinking oscillations
    expect(result.hasMicroBlinking).toBe(true);
    expect(result.blinkingOscillations).toBeGreaterThanOrEqual(6);
    expect(result.isStable).toBe(false);
  });

  test('detects infinite loader stuck above table headers', async ({
    page,
  }) => {
    // Setup page with persistent infinite loader
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head><title>Infinite Loading Table</title></head>
        <body>
          <div class="invoice-container">
            <div class="green-dots loaderImageContainer" style="width: 50px; height: 10px; display: block;"></div>
            <div class="table-header">
              <div class="header-cell">Invoice #</div>
            </div>
          </div>
        </body>
      </html>
    `);

    const stability = new InvoiceStabilityPage(page);
    stability.startStabilityMonitoring();

    const result = await stability.monitorMicroBlinkingAndTableLoader({
      durationMs: 1500,
      sampleIntervalMs: 350,
    });

    expect(result.isLoading).toBe(true);
    expect(result.isStable).toBe(false);
  });
});
