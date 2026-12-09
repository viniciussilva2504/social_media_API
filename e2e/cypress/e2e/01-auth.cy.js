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
import users from "../fixtures/users.json";
import { buildUser, textOfLength } from "../support/data";
import { loginPage } from "../support/pages/LoginPage";
import { registerPage } from "../support/pages/RegisterPage";
import { feedPage } from "../support/pages/FeedPage";
import { navBar } from "../support/pages/NavBar";

// buildUser() slices at 50, so pad a unique seed when a test needs an exact length.
function usernameOfLength(length) {
  const seed = buildUser("bnd").username;
  return `${seed}${textOfLength(length, "x")}`.slice(0, length);
}

function dropAttr(selector, attr) {
  cy.get(selector).invoke("removeAttr", attr);
}

function expectFlash(text) {
  cy.get(registerPage.selectors.flash).should("have.length", 1).and("have.text", text);
  cy.location("pathname").should("eq", "/register/");
}

function expectLoginFlash(text) {
  cy.get(loginPage.selectors.flash).should("have.length", 1).and("have.text", text);
  cy.location("pathname").should("eq", "/login/");
}

function expectFlashes(texts) {
  cy.get(registerPage.selectors.flash).should("have.length", texts.length);
  cy.get(registerPage.selectors.flash).each(($li, index) => {
    expect($li.text().trim()).to.eq(texts[index]);
  });
  cy.location("pathname").should("eq", "/register/");
}

describe("Auth — signup", () => {
  it("registers a new user with valid data and lands on the feed", () => {
    const user = buildUser("signup");

    registerPage.visit();
    registerPage.fill(user).submit();

    cy.location("pathname").should("eq", "/feed/");
    cy.get(feedPage.selectors.composeBox).should("be.visible");
    cy.get(navBar.selectors.logout).should("be.visible");
    cy.get(navBar.selectors.profileLink(user.username)).should("contain", `@${user.username}`);
  });

  it("registers a user without email (email is optional)", () => {
    const user = buildUser("noemail");

    registerPage.visit();
    registerPage.fill({ username: user.username, password: user.password });
    cy.get(registerPage.selectors.email).should("have.value", "");
    registerPage.submit();

    cy.location("pathname").should("eq", "/feed/");
    cy.get(navBar.selectors.profileLink(user.username)).should("contain", `@${user.username}`);
  });

  it("rejects a password shorter than 8 characters", () => {
    const user = buildUser("shortpw");

    registerPage.visit();
    // The inputs also advertise minlength="8", so a normal click never POSTs.
    // Drop it to reach the view. The view returns before Django's validators,
    // so a short AND common password (abc123) still shows only the length error.
    cy.get(registerPage.selectors.password).should("have.attr", "minlength", "8");
    cy.get(registerPage.selectors.passwordConfirm).should("have.attr", "minlength", "8");
    registerPage.fill({
      username: user.username,
      email: user.email,
      password: users.shortPassword,
    });
    dropAttr(registerPage.selectors.password, "minlength");
    dropAttr(registerPage.selectors.passwordConfirm, "minlength");
    registerPage.submit();

    expectFlash("Password must be at least 8 characters.");
  });

  it("rejects a purely numeric or very common password", () => {
    const numericUser = buildUser("numeric");

    registerPage.visit();
    registerPage
      .fill({
        username: numericUser.username,
        email: numericUser.email,
        password: users.numericPassword,
      })
      .submit();
    // "1234567890" fails two validators. CommonPasswordValidator runs first.
    expectFlashes(["This password is too common.", "This password is entirely numeric."]);

    const commonUser = buildUser("common");

    registerPage.visit();
    registerPage
      .fill({
        username: commonUser.username,
        email: commonUser.email,
        password: users.commonPassword,
      })
      .submit();

    expectFlash("This password is too common.");
  });

  it("rejects mismatching password confirmation", () => {
    const user = buildUser("mismatch");

    registerPage.visit();
    registerPage
      .fill({
        username: user.username,
        email: user.email,
        password: user.password,
        passwordConfirm: `${user.password}-no`,
      })
      .submit();

    expectFlash("Passwords do not match.");
  });

  it("rejects an already taken username", () => {
    const user = buildUser("taken");

    cy.createUser(user);
    registerPage.visit();
    registerPage.fill(user).submit();

    expectFlash("Username already taken.");
  });

  it("rejects username longer than 50 characters (boundary 50 vs 51)", () => {
    const accepted = usernameOfLength(50);

    registerPage.visit();
    cy.get(registerPage.selectors.username).should("have.attr", "maxlength", "50");
    registerPage
      .fill({
        username: accepted,
        email: `${accepted}@example.com`,
        password: users.validPassword,
      })
      .submit();

    cy.location("pathname").should("eq", "/feed/");
    cy.get(navBar.selectors.profileLink(accepted)).should("contain", `@${accepted}`);

    const rejected = usernameOfLength(51);

    cy.clearCookies();
    registerPage.visit();
    // maxlength="50" would swallow the 51st character, so the server message
    // "Username must be at most 50 characters." is only reachable past the HTML limit.
    dropAttr(registerPage.selectors.username, "maxlength");
    registerPage
      .fill({
        username: rejected,
        email: `${rejected}@example.com`,
        password: users.validPassword,
      })
      .submit();

    expectFlash("Username must be at most 50 characters.");
  });

  it("shows required-field validation when username/password are empty", () => {
    registerPage.visit();
    cy.get(registerPage.selectors.username).should("have.attr", "required");
    cy.get(registerPage.selectors.password).should("have.attr", "required");
    cy.get(registerPage.selectors.passwordConfirm).should("have.attr", "required");

    // Browser blocks the empty submit, so the flash is absent on the real form.
    registerPage.submit();
    cy.location("pathname").should("eq", "/register/");
    cy.get(registerPage.selectors.flash).should("not.exist");
    cy.get(registerPage.selectors.username).then(($el) => {
      expect($el[0].validity.valueMissing).to.eq(true);
    });

    // The view still returns this text when the POST arrives with empty fields.
    dropAttr(registerPage.selectors.username, "required");
    dropAttr(registerPage.selectors.password, "required");
    dropAttr(registerPage.selectors.passwordConfirm, "required");
    registerPage.submit();

    expectFlash("Username and password are required.");
  });
});

describe("Auth — login", () => {
  it("logs in with valid credentials and lands on the feed", () => {
    const user = buildUser("login");

    cy.createUser(user);
    loginPage.visit();
    loginPage.loginAs(user);

    cy.location("pathname").should("eq", "/feed/");
    cy.get(feedPage.selectors.composeBox).should("be.visible");
    cy.get(navBar.selectors.logout).should("be.visible");
    cy.get(navBar.selectors.profileLink(user.username)).should("contain", `@${user.username}`);
  });

  it("shows 'Invalid username or password.' for a wrong password", () => {
    const user = buildUser("badpw");

    cy.createUser(user);
    loginPage.visit();
    loginPage.loginAs({ username: user.username, password: `${user.password}-wrong` });

    expectLoginFlash("Invalid username or password.");
  });

  it("shows the same error for an unknown user (no user enumeration)", () => {
    const user = buildUser("missing");

    loginPage.visit();
    loginPage.loginAs(user);

    // Same copy as a wrong password: the form does not reveal whether the username exists.
    expectLoginFlash("Invalid username or password.");
  });

  it("keeps the session after reload", () => {
    const user = buildUser("session");

    cy.createUser(user);
    cy.login(user);
    feedPage.visit();

    cy.location("pathname").should("eq", "/feed/");
    cy.get(navBar.selectors.logout).should("be.visible");

    cy.reload();

    cy.location("pathname").should("eq", "/feed/");
    cy.get(navBar.selectors.logout).should("be.visible");
    cy.get(navBar.selectors.profileLink(user.username)).should("contain", `@${user.username}`);
  });
});

describe("Auth — logout and access control", () => {
  it("logout ends the session and /feed/ redirects to /login/ again", () => {
    const user = buildUser("logout");

    cy.createUser(user);
    cy.login(user);
    feedPage.visit();
    cy.logout();

    cy.location("pathname").should("eq", "/");
    cy.get(navBar.selectors.login).should("be.visible");
    cy.get(navBar.selectors.logout).should("not.exist");

    cy.visit("/feed/");
    cy.location("pathname").should("eq", "/login/");
    cy.location("search").should("eq", "?next=/feed/");
  });

  it("anonymous user is redirected from /post/new/ and /search/ to /login/", () => {
    cy.visit("/post/new/");
    cy.location("pathname").should("eq", "/login/");
    cy.location("search").should("eq", "?next=/post/new/");

    cy.visit("/search/");
    cy.location("pathname").should("eq", "/login/");
    cy.location("search").should("eq", "?next=/search/");
  });
});
