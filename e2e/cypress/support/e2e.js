// Loaded automatically before every spec file.
import "./commands";

// Presentation delay: slow commands down so a human can follow the run.
// Set to 0 for fast CI runs.
const COMMAND_DELAY = 1000;

if (COMMAND_DELAY > 0) {
  for (const command of ["visit", "click", "type"]) {
    Cypress.Commands.overwrite(command, (originalFn, ...args) => {
      const result = originalFn(...args);
      return new Promise((resolve) =>
        setTimeout(() => resolve(result), COMMAND_DELAY)
      );
    });
  }
}