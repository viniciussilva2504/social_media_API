const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    // Django dev server. Override with CYPRESS_BASE_URL=... when needed.
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:8000",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1280,
    viewportHeight: 720,
    defaultCommandTimeout: 8000,
    video: false,
    screenshotOnRunFailure: true,
    // One retry only in headless/CI runs, to absorb dev-server hiccups
    // without hiding real flakiness.
    retries: { runMode: 1, openMode: 0 },
    // The app loads Google Fonts; never let a slow third-party font block a test.
    blockHosts: ["fonts.googleapis.com", "fonts.gstatic.com"],
  },
});
