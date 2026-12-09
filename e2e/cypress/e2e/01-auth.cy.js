// WEEK 2 — auth: signup / login / logout  (TODO: write these specs)
//
// Real behaviour to cover (see docs/e2e/PLAN.md, week 2):
//   * /register/  -> username + optional email + password + password_confirm
//   * success     -> user is logged in and redirected to /feed/
//   * errors are shown in `.messages li.error` (server-side validation)
//   * /login/     -> success redirects to /feed/, failure shows
//                    "Invalid username or password."
//   * logout is a POST button in the nav (`button.nav-logout-btn`) -> redirects to /
//
// Helpers ready for you: buildUser(), cy.createUser(), cy.login(), cy.logout(),
// loginPage, registerPage, navBar.
import { buildUser } from "../support/data";
import { loginPage } from "../support/pages/LoginPage";
import { registerPage } from "../support/pages/RegisterPage";

describe("Auth — signup", () => {
  it.skip("TODO registers a new user with valid data and lands on the feed", () => {});
  it.skip("TODO registers a user without email (email is optional)", () => {});
  it.skip("TODO rejects a password shorter than 8 characters", () => {});
  it.skip("TODO rejects a purely numeric or very common password", () => {});
  it.skip("TODO rejects mismatching password confirmation", () => {});
  it.skip("TODO rejects an already taken username", () => {});
  it.skip("TODO rejects username longer than 50 characters (boundary 50 vs 51)", () => {});
  it.skip("TODO shows required-field validation when username/password are empty", () => {});
});

describe("Auth — login", () => {
  it.skip("TODO logs in with valid credentials and lands on the feed", () => {});
  it.skip("TODO shows 'Invalid username or password.' for a wrong password", () => {});
  it.skip("TODO shows the same error for an unknown user (no user enumeration)", () => {});
  it.skip("TODO keeps the session after reload", () => {});
});

describe("Auth — logout and access control", () => {
  it.skip("TODO logout ends the session and /feed/ redirects to /login/ again", () => {});
  it.skip("TODO anonymous user is redirected from /post/new/ and /search/ to /login/", () => {});
});
