// Test-data builders. Users are unique per call, so tests never depend on a
// clean database and can run in any order (and in parallel).
import users from "../fixtures/users.json";

let counter = 0;

export function buildUser(prefix = "e2e") {
  counter += 1;
  // username max length in the app is 50 characters
  const suffix = `${Date.now().toString(36)}${counter}${Cypress._.random(0, 999)}`;
  const username = `${prefix}_${suffix}`.slice(0, 50);
  return {
    username,
    email: `${username}@example.com`,
    password: users.validPassword,
  };
}

export function textOfLength(n, char = "a") {
  return char.repeat(n);
}
