// Custom commands for ant.social.
//
// The app is server-rendered Django with CSRF protection. The helpers below
// talk to the server with cy.request (fast, no UI) so that each spec only
// exercises through the UI what it is actually testing.
//
//   cy.createUser(user)            -> registers a user (no session kept)
//   cy.login(user)                 -> logged-in session (cached with cy.session)
//   cy.createPostViaApi(content)   -> creates a post as the logged-in user, yields the post id
//   cy.toggleFollowViaApi(username)-> follow/unfollow as the logged-in user
//   cy.logout()                    -> logs out through the UI button

import { buildUser } from "./data";

function csrfHeaders() {
  return cy.getCookie("csrftoken").then((cookie) => {
    expect(cookie, "csrftoken cookie").to.exist;
    return { "X-CSRFToken": cookie.value };
  });
}

Cypress.Commands.add("createUser", (user = buildUser()) => {
  // GET first so Django sets the csrftoken cookie
  cy.request("/register/");
  csrfHeaders().then((headers) => {
    cy.request({
      method: "POST",
      url: "/register/",
      form: true,
      headers,
      body: {
        username: user.username,
        email: user.email,
        password: user.password,
        password_confirm: user.password,
      },
      followRedirect: false,
    }).then((resp) => {
      // success = redirect to /feed/ ; failure re-renders the form with 200
      expect(resp.status, `register ${user.username}`).to.eq(302);
    });
  });
  // register_view logs the new user in; start every test from a clean state
  cy.clearCookies();
  return cy.wrap(user, { log: false });
});

Cypress.Commands.add("login", (user) => {
  cy.session(
    ["ant.social", user.username],
    () => {
      cy.request("/login/");
      csrfHeaders().then((headers) => {
        cy.request({
          method: "POST",
          url: "/login/",
          form: true,
          headers,
          body: { username: user.username, password: user.password },
          followRedirect: false,
        }).then((resp) => {
          expect(resp.status, `login ${user.username}`).to.eq(302);
          expect(resp.redirectedToUrl).to.match(/\/feed\/$/);
        });
      });
    },
    {
      validate() {
        cy.request({ url: "/feed/", followRedirect: false }).its("status").should("eq", 200);
      },
    }
  );
});

Cypress.Commands.add("logout", () => {
  cy.get("button.nav-logout-btn").click();
});

Cypress.Commands.add("createPostViaApi", (content) => {
  return csrfHeaders().then((headers) => {
    return cy
      .request({
        method: "POST",
        url: "/antisocial/v1/post/",
        headers,
        body: { content },
      })
      .then((resp) => {
        expect(resp.status).to.eq(201);
        return resp.body.id;
      });
  });
});

Cypress.Commands.add("toggleFollowViaApi", (username) => {
  return csrfHeaders().then((headers) => {
    return cy
      .request({
        method: "POST",
        url: `/antisocial/v1/follow/toggle/${username}/`,
        headers,
      })
      .its("body.status");
  });
});
