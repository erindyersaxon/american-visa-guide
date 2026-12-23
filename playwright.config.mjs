// Settings for the browser checks in test/pages (npm run test:pages).
// `npm test` doesn't use this file and needs no browser.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test/pages',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    browserName: 'chromium',
    screenshot: { mode: 'only-on-failure', fullPage: true },
    // The page's own animations would otherwise be caught half way.
    contextOptions: { reducedMotion: 'reduce' },
  },
  // Width only, without Playwright's phone emulation: that zooms out to fit
  // a page that is too wide, which hides the problem we look for.
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
  ],
});
