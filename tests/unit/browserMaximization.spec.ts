import { test, expect } from '../../src/fixtures/fixtures.js';

test.describe('Dynamic Browser Maximization Suite', () => {
  test('verifies browser is dynamically launched with full maximized dimensions', async ({
    page,
  }) => {
    await page.goto('about:blank');

    // Retrieve active viewport and window dimensions
    const dimensions = await page.evaluate(() => ({
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      availWidth: window.screen.availWidth,
      availHeight: window.screen.availHeight,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
    }));

    console.log('Detected Dynamically Maximized Dimensions:', dimensions);

    // Verify dimensions are fully maximized (at least 1920x1080 or matching screen)
    expect(dimensions.innerWidth).toBeGreaterThanOrEqual(1920);
    expect(dimensions.innerHeight).toBeGreaterThanOrEqual(900);
  });
});
