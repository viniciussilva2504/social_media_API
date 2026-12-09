// Page object for /login/
export class LoginPage {
  static path = "/login/";

  selectors = {
    heading: "h2",
    username: "#username",
    password: "#password",
    submit: "form button[type=submit]",
    registerLink: "a[href='/register/']",
    flash: ".messages li",
  };

  visit() {
    cy.visit(LoginPage.path);
    return this;
  }

  fillCredentials({ username, password }) {
    if (username !== undefined && username !== "") cy.get(this.selectors.username).type(username);
    if (password !== undefined && password !== "") {
      cy.get(this.selectors.password).type(password, { log: false });
    }
    return this;
  }

  submit() {
    cy.get(this.selectors.submit).click();
    return this;
  }

  loginAs(user) {
    return this.fillCredentials(user).submit();
  }
}

export const loginPage = new LoginPage();
