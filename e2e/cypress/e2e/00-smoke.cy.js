// WEEK 1 — setup + smoke
// Goal: prove the whole chain works (Django + DB + templates + static files +
// session login) with a handful of fast, stable checks.
import { buildUser } from "../support/data";
import { loginPage } from "../support/pages/LoginPage";
import { registerPage } from "../support/pages/RegisterPage";
import { feedPage } from "../support/pages/FeedPage";
import { navBar } from "../support/pages/NavBar";

describe("Smoke", () => {
  it("health endpoint reports the app and the database as ok", () => {
    cy.request("/health/").then((resp) => {
      expect(resp.status).to.eq(200);
      expect(resp.body).to.deep.equal({ status: "ok", database: "ok" });
    });
  });

  it("home page shows the brand and the join/login calls to action", () => {
    cy.visit("/");
    cy.title().should("contain", "ant.social");
    cy.get(".hero h1").should("have.text", "ant.social");
    cy.contains(".cta-buttons a", "join").should("have.attr", "href", "/register/");
    cy.contains(".cta-buttons a", "login").should("have.attr", "href", "/login/");
    cy.get(navBar.selectors.login).should("be.visible");
    cy.get(navBar.selectors.register).should("be.visible");
  });

  it("login page renders the form", () => {
    loginPage.visit();
    cy.get(loginPage.selectors.heading).should("have.text", "login");
    cy.get(loginPage.selectors.username).should("be.visible");
    cy.get(loginPage.selectors.password).should("have.attr", "type", "password");
    cy.get(loginPage.selectors.submit).should("be.visible");
  });

  it("register page renders the form", () => {
    registerPage.visit();
    cy.get(registerPage.selectors.heading).should("have.text", "register");
    cy.get(registerPage.selectors.username).should("be.visible");
    cy.get(registerPage.selectors.email).should("be.visible");
    cy.get(registerPage.selectors.password).should("be.visible");
    cy.get(registerPage.selectors.passwordConfirm).should("be.visible");
  });

  it("anonymous visitor is redirected from /feed/ to the login page", () => {
    cy.visit("/feed/");
    cy.location("pathname").should("eq", "/login/");
    cy.location("search").should("eq", "?next=/feed/");
  });

  it("a freshly created user can log in and reach the feed", () => {
    cy.createUser(buildUser("smoke")).then((user) => {
      cy.login(user);
      feedPage.visit();
      cy.location("pathname").should("eq", "/feed/");
      cy.get(feedPage.selectors.composeBox).should("be.visible");
      cy.get(navBar.selectors.logout).should("be.visible");
      cy.get(navBar.selectors.profileLink(user.username)).should("contain", `@${user.username}`);
    });
  });
});
